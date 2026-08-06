/*
    Logins for the control panel.

    Two ways in, both landing on the same two roles: the built-in accounts below, and Steam
    (see steam-openid.js). `admin` may change everything, `user` may watch the log window and
    start, stop and restart the bot but not touch the bot settings or the Rust+ pairing. Hiding
    those in the browser is only cosmetic, so the same rule is enforced on every route they use
    - see requireAdmin below.

    With Steam the role comes from two lists of SteamID64 in .env: GUI_ADMIN_STEAMIDS and
    GUI_USER_STEAMIDS. Whoever is in neither list cannot get in at all - there is deliberately
    no "first login becomes admin" shortcut. The user list is what the settings tab edits, the
    admin list is only ever touched by hand.

    Names and passwords live in .env next to the Discord token, which is in .gitignore. The names
    are seeded below, the passwords are generated on first run and exist nowhere in the repository.
    Changing a password is editing .env and restarting the panel; nothing here has to be edited.
    Password login stays as the way in when Steam is unreachable or the lists are empty.

    Sessions are a cookie signed with HMAC-SHA256 rather than server-side state: the panel
    autorestarts under pm2, and in-memory sessions would log everyone out every time. For
    the same reason the signing secret is generated once into .env instead of at startup.

    No new dependencies: node's own crypto is enough for this, and express-session plus a
    store would be a lot of machinery for two accounts.
*/

const Crypto = require('crypto');

const ConfigStore = require('./config-store.js');

const COOKIE_NAME = 'rpp_panel';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; /* 30 days */

/* A Steam login is two redirects with a stop at steamcommunity.com in between, so the state
   only has to survive a minute or two. */
const STATE_TTL_MS = 10 * 60 * 1000;

const ROLE_ADMIN = 'admin';
const ROLE_USER = 'user';

const KIND_PASSWORD = 'password';
const KIND_STEAM = 'steam';

const STEAMID_PATTERN = /^\d{17}$/;

/* Written to .env on first run. Only the names: a password hardcoded here would be committed,
   and the same string would then be the working password of every checkout of this repository -
   including the ones on someone else's machine. Passwords are generated instead, see GENERATED. */
const SEED = {
    GUI_ADMIN_USERNAME: 'admin',
    GUI_USER_USERNAME: 'user'
};

/* Generated once into .env, never present in the repository. Look them up in .env; the panel
   says so in its own log the first time it writes them. */
const GENERATED = {
    GUI_ADMIN_PASSWORD: 12,
    GUI_USER_PASSWORD: 12,
    GUI_SESSION_SECRET: 32
};

/* Keys that are allowed to stay empty, so they are seeded by absence rather than by being
   falsy - otherwise every panel start would rewrite .env with the same empty values.

   Both SteamID lists start empty on purpose. Nobody gets in through Steam until an id is put
   into one of them, and the admin list in particular is not something the panel writes: the
   ids live in .env only, they are not part of the repository. */
const OPTIONAL_SEED = {
    GUI_PUBLIC_URL: 'http://localhost:3000',
    GUI_STEAM_API_KEY: '',
    GUI_ADMIN_STEAMIDS: '',
    GUI_USER_STEAMIDS: ''
};

/* Adds whatever is missing to .env: the two account names, generated passwords, a signing secret
   and the Steam settings. Existing values are never overwritten, so a changed password survives a
   panel restart. */
function ensureCredentials() {
    const env = ConfigStore.readEnv();
    const missing = {};

    for (const [key, value] of Object.entries(SEED)) {
        if (!env[key]) missing[key] = value;
    }

    for (const [key, bytes] of Object.entries(GENERATED)) {
        if (!env[key]) missing[key] = Crypto.randomBytes(bytes).toString('hex');
    }

    for (const [key, value] of Object.entries(OPTIONAL_SEED)) {
        if (!Object.prototype.hasOwnProperty.call(env, key)) missing[key] = value;
    }

    if (Object.keys(missing).length === 0) return;

    ConfigStore.writeEnv(missing);

    /* Пароль не печатаем даже здесь: вывод панели идёт в файл лога и в окно логов в браузере. */
    if (missing.GUI_ADMIN_PASSWORD || missing.GUI_USER_PASSWORD) {
        console.log(`Пароли панели сгенерированы и записаны в ${ConfigStore.ENV_PATH}`);
    }
}

/* Where the panel is reachable from a browser. Steam needs an absolute return_to and realm, and
   behind a proxy that strips a secret path prefix the panel cannot work that out on its own. */
function publicUrl() {
    return ConfigStore.readEnv().GUI_PUBLIC_URL || OPTIONAL_SEED.GUI_PUBLIC_URL;
}

function steamApiKey() {
    return ConfigStore.readEnv().GUI_STEAM_API_KEY || '';
}

function readSteamIds(key) {
    const raw = ConfigStore.readEnv()[key] || '';

    return raw.split(/[,\s;]+/).map(id => id.trim()).filter(id => STEAMID_PATTERN.test(id));
}

/* Role of a SteamID64, or null when it is in neither list and therefore has no access. The admin
   list wins, so an id in both is an admin. */
function roleForSteamId(steamId) {
    if (!STEAMID_PATTERN.test(String(steamId))) return null;

    if (readSteamIds('GUI_ADMIN_STEAMIDS').includes(steamId)) return ROLE_ADMIN;
    if (readSteamIds('GUI_USER_STEAMIDS').includes(steamId)) return ROLE_USER;

    return null;
}

/* The list the settings tab shows and edits. Admin ids are deliberately not part of it. */
function readAllowedSteamIds() {
    return readSteamIds('GUI_USER_STEAMIDS');
}

function writeAllowedSteamIds(steamIds) {
    const list = Array.isArray(steamIds) ? steamIds : [];
    const errors = [];
    const clean = [];

    for (const value of list) {
        const steamId = String(value).trim();

        if (!STEAMID_PATTERN.test(steamId)) {
            errors.push(`"${steamId}" не похож на Steam ID (нужно 17 цифр)`);
            continue;
        }

        if (!clean.includes(steamId)) clean.push(steamId);
    }

    if (errors.length > 0) return { ok: false, errors: errors, steamIds: readAllowedSteamIds() };

    ConfigStore.writeEnv({ GUI_USER_STEAMIDS: clean.join(',') });

    return { ok: true, errors: [], steamIds: clean };
}

/* Аккаунт без пароля в .env не работает вовсе - ни для входа, ни для проверки старой cookie.
   Подставить тут значение по умолчанию значило бы вернуть рабочий пароль в репозиторий. */
function readAccounts() {
    const env = ConfigStore.readEnv();

    return [
        {
            username: env.GUI_ADMIN_USERNAME || SEED.GUI_ADMIN_USERNAME,
            password: env.GUI_ADMIN_PASSWORD || '',
            role: ROLE_ADMIN
        },
        {
            username: env.GUI_USER_USERNAME || SEED.GUI_USER_USERNAME,
            password: env.GUI_USER_PASSWORD || '',
            role: ROLE_USER
        }
    ].filter(account => account.password !== '');
}

function readSecret() {
    return ConfigStore.readEnv().GUI_SESSION_SECRET || '';
}

/* Length-independent constant time compare: timingSafeEqual throws on a length mismatch,
   and the lengths themselves are compared through the digests. */
function safeEqual(a, b) {
    const digestA = Crypto.createHash('sha256').update(String(a)).digest();
    const digestB = Crypto.createHash('sha256').update(String(b)).digest();

    return Crypto.timingSafeEqual(digestA, digestB);
}

function findAccount(username, password) {
    let match = null;

    /* Every account is checked even after a hit, so the time taken does not reveal which
       name exists. */
    for (const account of readAccounts()) {
        const ok = safeEqual(account.username, username) && safeEqual(account.password, password);

        if (ok) match = account;
    }

    return match;
}

function sign(payload) {
    return Crypto.createHmac('sha256', readSecret()).update(payload).digest('base64url');
}

function createToken(account) {
    const session = {
        username: account.username,
        role: account.role,
        kind: account.kind === KIND_STEAM ? KIND_STEAM : KIND_PASSWORD,
        exp: Date.now() + SESSION_TTL_MS
    };

    if (session.kind === KIND_STEAM) {
        session.steamId = account.steamId;
        /* Name and avatar are looked up once at login and carried in the cookie: the panel has
           nowhere to keep them, and re-asking Steam on every request would be absurd. A renamed
           profile therefore shows up after the next login. */
        session.displayName = account.displayName || null;
        session.avatar = account.avatar || null;
    }

    const payload = Buffer.from(JSON.stringify(session)).toString('base64url');

    return `${payload}.${sign(payload)}`;
}

/* Ties the redirect back from Steam to a redirect this panel actually started, and puts an
   expiry on it so an old login link cannot be replayed later. Signed with the same secret as
   the session cookie, so there is nothing to store server side. */
function createState() {
    const payload = Buffer.from(JSON.stringify({
        exp: Date.now() + STATE_TTL_MS
    })).toString('base64url');

    return `${payload}.${sign(payload)}`;
}

function readState(state) {
    if (typeof state !== 'string') return false;

    const dot = state.lastIndexOf('.');
    if (dot === -1) return false;

    const payload = state.slice(0, dot);

    if (!safeEqual(state.slice(dot + 1), sign(payload))) return false;

    try {
        const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));

        return typeof parsed.exp === 'number' && parsed.exp >= Date.now();
    }
    catch (error) {
        return false;
    }
}

/* The session carried by a token, or null if it is missing, forged or expired. */
function readToken(token) {
    if (typeof token !== 'string') return null;

    const dot = token.lastIndexOf('.');
    if (dot === -1) return null;

    const payload = token.slice(0, dot);
    const signature = token.slice(dot + 1);

    if (!safeEqual(signature, sign(payload))) return null;

    let session = null;

    try {
        session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    }
    catch (error) {
        return null;
    }

    if (!session || typeof session.exp !== 'number' || session.exp < Date.now()) return null;
    if (session.role !== ROLE_ADMIN && session.role !== ROLE_USER) return null;

    if (session.kind === KIND_STEAM) {
        /* The role is recomputed from .env on every request rather than trusted from the cookie,
           so removing an id from the allowed list logs that person out at once instead of at the
           end of the 30 days. */
        const role = roleForSteamId(session.steamId);

        if (role === null || role !== session.role) return null;

        return {
            username: session.username,
            role: role,
            kind: KIND_STEAM,
            steamId: session.steamId,
            displayName: session.displayName || null,
            avatar: session.avatar || null
        };
    }

    /* A password change should not leave old cookies working, and neither should a renamed
       account. */
    const accounts = readAccounts();
    if (!accounts.some(account => account.username === session.username && account.role === session.role)) {
        return null;
    }

    return { username: session.username, role: session.role, kind: KIND_PASSWORD };
}

/* Express does not parse cookies on its own and cookie-parser is not a dependency, so the
   one cookie this panel sets is picked out of the header by hand. */
function readCookie(header, name) {
    if (typeof header !== 'string') return null;

    for (const part of header.split(';')) {
        const separator = part.indexOf('=');
        if (separator === -1) continue;

        if (part.slice(0, separator).trim() === name) {
            return decodeURIComponent(part.slice(separator + 1).trim());
        }
    }

    return null;
}

function readSession(req) {
    return readToken(readCookie(req.headers.cookie, COOKIE_NAME));
}

/* Path is / because nginx strips the secret prefix before proxying and the panel has no
   way to learn what it was. Secure is set from the proxy's own header for the same
   reason: from here the connection is plain http either way. */
function cookieOptions(req) {
    const forwarded = req.headers['x-forwarded-proto'];
    const https = req.secure || (typeof forwarded === 'string' && forwarded.split(',')[0].trim() === 'https');

    return {
        httpOnly: true,
        sameSite: 'lax',
        secure: https,
        path: '/',
        maxAge: SESSION_TTL_MS
    };
}

function setSessionCookie(req, res, account) {
    res.cookie(COOKIE_NAME, createToken(account), cookieOptions(req));
}

function clearSessionCookie(req, res) {
    const options = cookieOptions(req);

    delete options.maxAge;
    res.clearCookie(COOKIE_NAME, options);
}

/* Path to the login page as seen from the request being answered. Relative for the same reason
   as the cookie path: nginx strips the secret prefix and the panel cannot know what it was.

   The number of levels has to match the depth of the request, though. A bare "login.html" is
   only correct at the root: from /auth/steam/return the browser would resolve it to
   /auth/steam/login.html, which has no route either, lands back here and redirects to itself
   until the browser gives up with ERR_TOO_MANY_REDIRECTS. */
function loginPath(req) {
    const segments = req.path.split('/').filter(segment => segment !== '');
    const levels = req.path.endsWith('/') ? segments.length : segments.length - 1;

    return `${'../'.repeat(levels > 0 ? levels : 0)}login.html`;
}

/* An unauthenticated API call gets a 401 the page can react to; anything else is a browser
   asking for the panel, and is sent to the login page. */
function requireAuth(req, res, next) {
    const session = readSession(req);

    if (!session) {
        if (req.path.startsWith('/api/')) {
            return res.status(401).json({ error: 'Требуется вход' });
        }

        return res.redirect(loginPath(req));
    }

    req.session = session;
    next();
}

function requireAdmin(req, res, next) {
    if (!req.session || req.session.role !== ROLE_ADMIN) {
        return res.status(403).json({ error: 'Недостаточно прав' });
    }

    next();
}

module.exports = {
    COOKIE_NAME,
    ROLE_ADMIN,
    ROLE_USER,
    KIND_PASSWORD,
    KIND_STEAM,
    ensureCredentials,
    findAccount,
    readSession,
    setSessionCookie,
    clearSessionCookie,
    requireAuth,
    requireAdmin,
    publicUrl,
    steamApiKey,
    roleForSteamId,
    readAllowedSteamIds,
    writeAllowedSteamIds,
    createState,
    readState
};
