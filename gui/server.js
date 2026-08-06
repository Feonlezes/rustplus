/*
    Web control panel for rustplusplus.

    Serves a single page that shows the bot's live console output and offers start,
    stop and restart buttons. The bot itself is owned by the pm2 daemon (see
    bot-manager.js), not by this process.

    The panel has its own login with two roles, see auth.js. Everything below the login
    routes is behind it, the WebSocket included.

    The server binds to localhost only. In production nginx terminates TLS, applies
    basic auth and proxies a secret path here. Because of that path prefix every URL
    the page requests is relative and the WebSocket endpoint is resolved from
    window.location, so the panel works both at / and under /rustplus-panel/.
*/

const Express = require('express');
const Fs = require('fs');
const Http = require('http');
const Path = require('path');
const { WebSocketServer } = require('ws');

const Auth = require('./auth.js');
const ConfigStore = require('./config-store.js');
const PairingStore = require('./pairing-store.js');
const Steam = require('./steam-openid.js');
const { BotManager, LOG_BUFFER_LIMIT } = require('./bot-manager.js');

const HOST = process.env.GUI_HOST || '127.0.0.1';
const PORT = parseInt(process.env.GUI_PORT || '3000', 10);

const ROOT = Path.join(__dirname, '..');

/* pm2 writes the bot's out_file and error_file before the bot gets far enough to create
   this directory itself, so it has to exist up front. */
Fs.mkdirSync(Path.join(ROOT, 'logs'), { recursive: true });

const manager = new BotManager();

/* Everything the sidebar shows. The paired server's name is added here rather than in
   bot-manager, which only knows about pm2, and it goes into the status rather than into
   /api/me because the sidebar has to notice when the pairing changes. */
async function currentStatus() {
    const status = await manager.getStatus();

    status.serverTitle = PairingStore.readActiveServerTitle();

    return status;
}

const app = Express();
app.use(Express.json());

const PUBLIC_DIR = Path.join(__dirname, 'public');

/* The only files served to someone who is not logged in: the login page, its stylesheet and
   the Steam sign-in image on it. Every path is matched literally, so nothing else under
   public/ can be reached through this. */
app.get(['/login.html', '/style.css', '/steam-signin.png'], (req, res) => {
    res.sendFile(Path.join(PUBLIC_DIR, req.path));
});

app.post('/api/login', (req, res) => {
    const body = req.body || {};
    const account = Auth.findAccount(String(body.username ?? ''), String(body.password ?? ''));

    if (!account) {
        return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    Auth.setSessionCookie(req, res, account);
    res.json({ ok: true, username: account.username, role: account.role });
});

app.post('/api/logout', (req, res) => {
    Auth.clearSessionCookie(req, res);
    res.json({ ok: true });
});

/* Steam login. Both routes are public by necessity: this is how someone who is not logged in
   yet gets a session. Absolute redirects built from GUI_PUBLIC_URL, because Steam needs an
   absolute return_to anyway and the panel cannot reconstruct its own external address. */
app.get('/auth/steam', (req, res) => {
    res.redirect(Steam.buildAuthUrl(Auth.publicUrl(), Auth.createState()));
});

app.get('/auth/steam/return', async (req, res) => {
    const base = Auth.publicUrl().endsWith('/') ? Auth.publicUrl() : `${Auth.publicUrl()}/`;
    const fail = code => res.redirect(`${base}login.html?error=${code}`);

    try {
        if (!Auth.readState(req.query.state)) return fail('state');

        /* Checks the signature with Steam itself. Everything here arrived through the browser,
           so nothing in it can be trusted before that. */
        const steamId = await Steam.verify(req.query);

        if (steamId === null) return fail('verify');

        const role = Auth.roleForSteamId(steamId);

        if (role === null) return fail('forbidden');

        const profile = await Steam.fetchProfile(steamId, Auth.steamApiKey());

        Auth.setSessionCookie(req, res, {
            username: profile.displayName || steamId,
            role: role,
            kind: Auth.KIND_STEAM,
            steamId: steamId,
            displayName: profile.displayName,
            avatar: profile.avatar
        });

        res.redirect(base);
    }
    catch (error) {
        fail('failed');
    }
});

app.use(Auth.requireAuth);

/* xterm.js is served out of node_modules instead of a CDN: the panel sits behind basic
   auth on a host that should not be making outbound requests to render its own UI. */
app.use('/vendor/xterm', Express.static(Path.join(ROOT, 'node_modules', '@xterm', 'xterm')));
app.use('/vendor/addon-fit', Express.static(Path.join(ROOT, 'node_modules', '@xterm', 'addon-fit')));
app.use(Express.static(PUBLIC_DIR));

/* Who the page is talking as. The frontend hides the parts a plain user has no access to
   based on this. The bot name rides along because the sidebar needs it before the bot has
   logged in once, and a plain user cannot read it from /api/config. */
app.get('/api/me', (req, res) => {
    let botUsername = '';

    try {
        botUsername = ConfigStore.readSettings().username || '';
    }
    catch (error) {
        /* Only affects the placeholder in the sidebar. */
    }

    res.json(Object.assign({ botUsername: botUsername }, req.session));
});

app.get('/api/status', async (req, res) => {
    try {
        res.json(await currentStatus());
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/start', async (req, res) => {
    try {
        const result = await manager.start();

        if (!result.ok && result.reason === 'already-running') {
            return res.status(409).json({ error: 'Бот уже запущен' });
        }

        res.json({ ok: true, status: await currentStatus() });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/stop', async (req, res) => {
    try {
        const result = await manager.stop();

        if (!result.ok && result.reason === 'not-running') {
            return res.status(409).json({ error: 'Бот не запущен' });
        }

        res.json({ ok: true, status: await currentStatus() });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/* Returns the real token and client id, not masked ones: the settings tab has to be able
   to reveal and copy them. Admin only for exactly that reason. */
app.get('/api/config', Auth.requireAdmin, (req, res) => {
    try {
        res.json(ConfigStore.readSettings());
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/config', Auth.requireAdmin, async (req, res) => {
    try {
        const result = ConfigStore.writeSettings(req.body || {});

        if (!result.ok) {
            return res.status(400).json({ error: result.errors.join('. ') });
        }

        const status = await currentStatus();

        /* Discord credentials are read once at startup, so a running bot keeps using the
           old ones until it is restarted. */
        res.json({
            ok: true,
            settings: ConfigStore.readSettings(),
            restartNeeded: status.running
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/* SteamID64 тех, кому разрешён вход под ролью user. Список правится с вкладки настроек, админские
   id в нём не участвуют и остаются только в .env. */
app.get('/api/allowed-users', Auth.requireAdmin, (req, res) => {
    try {
        res.json({ steamIds: Auth.readAllowedSteamIds() });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/allowed-users', Auth.requireAdmin, (req, res) => {
    try {
        const result = Auth.writeAllowedSteamIds((req.body || {}).steamIds);

        if (!result.ok) {
            return res.status(400).json({ error: result.errors.join('. ') });
        }

        /* Роль Steam-сессии проверяется по этому списку на каждом запросе, поэтому удалённый
           отсюда человек теряет доступ сразу, без перезапуска панели. */
        res.json({ ok: true, steamIds: result.steamIds });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/restart', async (req, res) => {
    try {
        await manager.restart();
        res.json({ ok: true, status: await currentStatus() });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/* Rust+ pairing. `guilds` is empty until the bot has run once and written an instance
   file, and the panel has nothing to attach a server to before that. */
app.get('/api/pairing', Auth.requireAdmin, (req, res) => {
    try {
        const guilds = PairingStore.listGuilds();
        const requested = req.query.guildId;
        const guildId = guilds.includes(requested) ? requested : (guilds[0] || null);

        res.json({
            guilds: guilds,
            guildId: guildId,
            server: guildId === null ? null : PairingStore.readPairing(guildId)
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/pairing', Auth.requireAdmin, async (req, res) => {
    try {
        const body = req.body || {};
        const guildId = body.guildId;

        if (!PairingStore.listGuilds().includes(guildId)) {
            return res.status(400).json({ error: 'Неизвестный Discord-сервер' });
        }

        const check = PairingStore.validate(body);

        if (!check.ok) {
            return res.status(400).json({ error: check.errors.join('. ') });
        }

        /* The bot keeps the instance in memory and rewrites the file on every change, so
           a write while it runs would be overwritten a moment later. It is stopped around
           the write and put back only if it was running to begin with. */
        const wasRunning = (await currentStatus()).running;

        if (wasRunning) await manager.stop();

        PairingStore.writePairing(guildId, check.values, body.originalServerId || null);

        if (wasRunning) await manager.start();

        res.json({
            ok: true,
            restarted: wasRunning,
            server: PairingStore.readPairing(guildId),
            status: await currentStatus()
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const server = Http.createServer(app);

/* Attached by hand instead of passing `server` to WebSocketServer: the upgrade has to be
   refused before the socket is handed over when there is no session, otherwise the log
   stream would be readable without logging in. */
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (url.pathname !== '/ws') {
        socket.destroy();
        return;
    }

    const session = Auth.readSession(req);

    if (!session) {
        socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
    }

    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
});

function send(socket, message) {
    if (socket.readyState === socket.OPEN) {
        socket.send(JSON.stringify(message));
    }
}

function broadcast(message) {
    const payload = JSON.stringify(message);

    for (const client of wss.clients) {
        if (client.readyState === client.OPEN) {
            client.send(payload);
        }
    }
}

wss.on('connection', async socket => {
    /* Replay the current run so a reload or a second device does not start from an
       empty window. */
    send(socket, { type: 'history', entries: manager.getLogBuffer() });

    try {
        send(socket, { type: 'status', status: await currentStatus() });
    }
    catch (error) {
        send(socket, { type: 'log', entry: { stream: 'sys', data: `Ошибка pm2: ${error.message}` } });
    }
});

manager.on('log', entry => broadcast({ type: 'log', entry: entry }));
manager.on('cleared', () => broadcast({ type: 'cleared' }));

manager.on('state', async () => {
    try {
        broadcast({ type: 'status', status: await currentStatus() });
    }
    catch (error) {
        /* pm2 reports state changes faster than describe() settles; a failure here only
           means this particular refresh is skipped, the poll below catches up. */
    }
});

/* pm2 has no event for memory and cpu, so those are polled. This also repairs the
   status display if a bus event was ever missed. While the bot is stopped the status
   does not change, so identical payloads are dropped rather than pushed every tick. */
const STATUS_POLL_MS = 3000;

let lastStatusJson = null;

setInterval(async () => {
    if (wss.clients.size === 0) return;

    try {
        const status = await currentStatus();
        const json = JSON.stringify(status);

        if (json === lastStatusJson) return;

        lastStatusJson = json;
        broadcast({ type: 'status', status: status });
    }
    catch (error) {
        /* ignored, see above */
    }
}, STATUS_POLL_MS);

async function main() {
    /* Seeds the two panel accounts and the session secret into .env if they are not there
       yet, so a fresh checkout can be logged into without editing anything. */
    Auth.ensureCredentials();

    try {
        await manager.connect();
    }
    catch (error) {
        console.error(`Не удалось подключиться к pm2: ${error.message}`);
        process.exit(1);
    }

    server.listen(PORT, HOST, () => {
        console.log(`Панель rustplusplus: http://${HOST}:${PORT}`);
        console.log(`Буфер логов: ${LOG_BUFFER_LIMIT} строк, очищается при каждом запуске бота`);
    });
}

/* The panel deliberately leaves the bot running when it shuts down: that independence
   is the whole reason the bot lives in pm2. */
for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
        manager.disconnect();
        server.close(() => process.exit(0));
    });
}

main();
