/*
    Logins for the control panel.

    Two accounts with fixed roles: `admin` may change everything, `user` may watch the log
    window and start, stop and restart the bot but not touch the bot settings or the Rust+
    pairing. Hiding those in the browser is only cosmetic, so the same rule is enforced on
    every route they use - see requireAdmin below.

    Names and passwords live in .env next to the Discord token, which is in .gitignore, and
    are seeded with the defaults below the first time the panel runs. Changing a password is
    editing .env and restarting the panel; nothing here has to be edited.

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

const ROLE_ADMIN = 'admin';
const ROLE_USER = 'user';

/* Written to .env on first run. Present in the repository on purpose: they are starter
   credentials for a panel that also sits behind nginx, and the copy that actually gets
   used lives in an untracked file the moment the panel starts. */
const SEED = {
    GUI_ADMIN_USERNAME: 'admin',
    GUI_ADMIN_PASSWORD: 'admin123321444',
    GUI_USER_USERNAME: 'user',
    GUI_USER_PASSWORD: 'user123444'
};

/* Adds whatever is missing to .env: the two accounts and a signing secret. Existing values
   are never overwritten, so a changed password survives a panel restart. */
function ensureCredentials() {
    const env = ConfigStore.readEnv();
    const missing = {};

    for (const [key, value] of Object.entries(SEED)) {
        if (!env[key]) missing[key] = value;
    }

    if (!env.GUI_SESSION_SECRET) {
        missing.GUI_SESSION_SECRET = Crypto.randomBytes(32).toString('hex');
    }

    if (Object.keys(missing).length > 0) ConfigStore.writeEnv(missing);
}

function readAccounts() {
    const env = ConfigStore.readEnv();

    return [
        {
            username: env.GUI_ADMIN_USERNAME || SEED.GUI_ADMIN_USERNAME,
            password: env.GUI_ADMIN_PASSWORD || SEED.GUI_ADMIN_PASSWORD,
            role: ROLE_ADMIN
        },
        {
            username: env.GUI_USER_USERNAME || SEED.GUI_USER_USERNAME,
            password: env.GUI_USER_PASSWORD || SEED.GUI_USER_PASSWORD,
            role: ROLE_USER
        }
    ];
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
    const payload = Buffer.from(JSON.stringify({
        username: account.username,
        role: account.role,
        exp: Date.now() + SESSION_TTL_MS
    })).toString('base64url');

    return `${payload}.${sign(payload)}`;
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

    /* A password change should not leave old cookies working, and neither should a renamed
       account. */
    const accounts = readAccounts();
    if (!accounts.some(account => account.username === session.username && account.role === session.role)) {
        return null;
    }

    return { username: session.username, role: session.role };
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

/* An unauthenticated API call gets a 401 the page can react to; anything else is a browser
   asking for the panel, and is sent to the login page. */
function requireAuth(req, res, next) {
    const session = readSession(req);

    if (!session) {
        if (req.path.startsWith('/api/')) {
            return res.status(401).json({ error: 'Требуется вход' });
        }

        return res.redirect('login.html');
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
    ensureCredentials,
    findAccount,
    readSession,
    setSessionCookie,
    clearSessionCookie,
    requireAuth,
    requireAdmin
};
