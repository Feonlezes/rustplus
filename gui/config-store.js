/*
    Reads and writes the three bot settings the panel exposes: bot name, client id and
    token.

    Values are stored in .env rather than patched into config/index.js. The bot's config
    already prefers process.env over its own defaults, so pm2 only has to hand these
    variables to the bot at startup and nothing in the bot needs changing. .env is in
    .gitignore, which keeps the token out of a tracked file.

    readEnv and writeEnv are the generic half of that and are used by gui/auth.js too,
    which keeps its panel logins in the same file.

    Kept dependency-free (fs and path only) because ecosystem.config.js requires this
    module, and that file is also loaded by the pm2 CLI.
*/

const Fs = require('fs');
const Path = require('path');

const ROOT = Path.join(__dirname, '..');
const ENV_PATH = Path.join(ROOT, '.env');

/* Panel field name -> environment variable read by config/index.js */
const FIELDS = {
    username: 'RPP_DISCORD_USERNAME',
    clientId: 'RPP_DISCORD_CLIENT_ID',
    token: 'RPP_DISCORD_TOKEN'
};

/* Every key currently in .env. */
function readEnv() {
    if (!Fs.existsSync(ENV_PATH)) return {};

    const result = {};

    for (const rawLine of Fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
        const line = rawLine.trim();

        if (line === '' || line.startsWith('#')) continue;

        const separator = line.indexOf('=');
        if (separator === -1) continue;

        const key = line.slice(0, separator).trim();
        let value = line.slice(separator + 1).trim();

        /* Tolerate quoted values even though this module never writes them. */
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }

        result[key] = value;
    }

    return result;
}

/* Effective settings for the panel form: what is in .env, falling back to whatever
   config/index.js resolves to, so the fields are never blank on first open. */
function readSettings() {
    const fromFile = readEnv();
    const config = require('../config');

    const fallback = {
        username: config.discord.username || '',
        clientId: String(config.discord.clientId || ''),
        token: config.discord.token || ''
    };

    const settings = {};

    for (const [field, envKey] of Object.entries(FIELDS)) {
        settings[field] = Object.prototype.hasOwnProperty.call(fromFile, envKey)
            ? fromFile[envKey]
            : fallback[field];
    }

    return settings;
}

/* Only what .env actually defines. Keys absent here are left unset so the defaults in
   config/index.js still apply. */
function getBotEnv() {
    const fromFile = readEnv();
    const env = {};

    for (const envKey of Object.values(FIELDS)) {
        if (fromFile[envKey] !== undefined && fromFile[envKey] !== '') {
            env[envKey] = fromFile[envKey];
        }
    }

    return env;
}

function validate(settings) {
    const errors = [];
    const username = String(settings.username ?? '').trim();
    const clientId = String(settings.clientId ?? '').trim();
    const token = String(settings.token ?? '').trim();

    if (username === '') {
        errors.push('Имя бота не может быть пустым');
    }

    if (!/^\d{15,25}$/.test(clientId)) {
        errors.push('bot id должен состоять только из цифр (17-19 знаков)');
    }

    if (token.length < 30 || /\s/.test(token)) {
        errors.push('bot token выглядит неверно: слишком короткий или содержит пробелы');
    }

    return {
        ok: errors.length === 0,
        errors: errors,
        values: { username: username, clientId: clientId, token: token }
    };
}

/* Rewrites the given keys in place and leaves every other line of .env untouched, so
   unrelated variables a user put there survive a save from the panel. Keys that are not
   in the file yet are appended. */
function writeEnv(values) {
    const existing = Fs.existsSync(ENV_PATH)
        ? Fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)
        : [];

    /* The file ends with a newline, which splits into a trailing empty element. Dropping
       it here keeps appended keys from landing after a stray blank line. */
    while (existing.length > 0 && existing[existing.length - 1].trim() === '') {
        existing.pop();
    }

    const written = new Set();
    const lines = [];

    for (const rawLine of existing) {
        const separator = rawLine.indexOf('=');
        const key = separator === -1 ? null : rawLine.slice(0, separator).trim();

        if (key && Object.prototype.hasOwnProperty.call(values, key)) {
            lines.push(`${key}=${values[key]}`);
            written.add(key);
        }
        else {
            lines.push(rawLine);
        }
    }

    for (const [key, value] of Object.entries(values)) {
        if (written.has(key)) continue;

        lines.push(`${key}=${value}`);
    }

    /* Collapse trailing blank lines that accumulate across saves. */
    while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
        lines.pop();
    }

    Fs.writeFileSync(ENV_PATH, lines.join('\n') + '\n', 'utf8');
}

function writeSettings(settings) {
    const check = validate(settings);

    if (!check.ok) return check;

    const values = {};

    for (const [field, envKey] of Object.entries(FIELDS)) {
        values[envKey] = check.values[field];
    }

    writeEnv(values);

    return check;
}

module.exports = {
    ENV_PATH,
    FIELDS,
    readEnv,
    writeEnv,
    readSettings,
    getBotEnv,
    validate,
    writeSettings
};
