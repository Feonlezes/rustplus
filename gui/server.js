/*
    Web control panel for rustplusplus.

    Serves a single page that shows the bot's live console output and offers start,
    stop and restart buttons. The bot itself is owned by the pm2 daemon (see
    bot-manager.js), not by this process.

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

const ConfigStore = require('./config-store.js');
const { BotManager, LOG_BUFFER_LIMIT } = require('./bot-manager.js');

const HOST = process.env.GUI_HOST || '127.0.0.1';
const PORT = parseInt(process.env.GUI_PORT || '3000', 10);

const ROOT = Path.join(__dirname, '..');

/* pm2 writes the bot's out_file and error_file before the bot gets far enough to create
   this directory itself, so it has to exist up front. */
Fs.mkdirSync(Path.join(ROOT, 'logs'), { recursive: true });

const manager = new BotManager();

const app = Express();
app.use(Express.json());

/* xterm.js is served out of node_modules instead of a CDN: the panel sits behind basic
   auth on a host that should not be making outbound requests to render its own UI. */
app.use('/vendor/xterm', Express.static(Path.join(ROOT, 'node_modules', '@xterm', 'xterm')));
app.use('/vendor/addon-fit', Express.static(Path.join(ROOT, 'node_modules', '@xterm', 'addon-fit')));
app.use(Express.static(Path.join(__dirname, 'public')));

app.get('/api/status', async (req, res) => {
    try {
        res.json(await manager.getStatus());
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

        res.json({ ok: true, status: await manager.getStatus() });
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

        res.json({ ok: true, status: await manager.getStatus() });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/* Returns the real token and client id, not masked ones: the settings tab has to be able
   to reveal and copy them. The panel is reachable only behind basic auth on localhost. */
app.get('/api/config', (req, res) => {
    try {
        res.json(ConfigStore.readSettings());
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/config', async (req, res) => {
    try {
        const result = ConfigStore.writeSettings(req.body || {});

        if (!result.ok) {
            return res.status(400).json({ error: result.errors.join('. ') });
        }

        const status = await manager.getStatus();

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

app.post('/api/restart', async (req, res) => {
    try {
        await manager.restart();
        res.json({ ok: true, status: await manager.getStatus() });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const server = Http.createServer(app);
const wss = new WebSocketServer({ server: server, path: '/ws' });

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
        send(socket, { type: 'status', status: await manager.getStatus() });
    }
    catch (error) {
        send(socket, { type: 'log', entry: { stream: 'sys', data: `Ошибка pm2: ${error.message}` } });
    }
});

manager.on('log', entry => broadcast({ type: 'log', entry: entry }));
manager.on('cleared', () => broadcast({ type: 'cleared' }));

manager.on('state', async () => {
    try {
        broadcast({ type: 'status', status: await manager.getStatus() });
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
        const status = await manager.getStatus();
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
