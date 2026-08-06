/*
    Reads and writes the Rust+ server pairing kept in instances/<guildId>.json.

    Normally an entry in `serverList` is created by the FCM listener when someone presses
    "pair" in the Rust+ app (see src/util/FcmListener.js, pairingServer). This module
    produces the same entry from values typed into the panel, so a server can be paired
    without being in game.

    Only four values are needed to connect: server ip, Rust+ app port, the steam id of the
    player the token belongs to and that player's token. Everything else in the entry is
    presentation, and is filled with the same defaults the FCM path uses.

    Writes go straight to the file. That is only safe while the bot is stopped: the bot
    holds the whole instance in memory and rewrites the file on every setInstance(), so a
    write underneath a running bot would be lost. The caller is responsible for stopping
    it first.
*/

const Fs = require('fs');
const Path = require('path');

const Constants = require('../src/util/constants.js');

const ROOT = Path.join(__dirname, '..');
const INSTANCES_DIR = Path.join(ROOT, 'instances');

/* int32 in rustplus.proto, so a token is allowed to be negative. */
const PLAYER_TOKEN_MIN = -2147483648;
const PLAYER_TOKEN_MAX = 2147483647;

function instancePath(guildId) {
    return Path.join(INSTANCES_DIR, `${guildId}.json`);
}

/* Guild ids the bot has already written an instance for. The panel cannot invent one:
   an instance also holds the ids of the channels the bot creates in Discord. */
function listGuilds() {
    if (!Fs.existsSync(INSTANCES_DIR)) return [];

    return Fs.readdirSync(INSTANCES_DIR)
        .filter(file => file.endsWith('.json'))
        .map(file => file.slice(0, -'.json'.length))
        .sort();
}

function readInstance(guildId) {
    return JSON.parse(Fs.readFileSync(instancePath(guildId), 'utf8'));
}

function writeInstance(guildId, instance) {
    Fs.writeFileSync(instancePath(guildId), JSON.stringify(instance, null, 2));
}

/* The pairing the modal opens on: the active server if there is one, otherwise the only
   entry in the list. With several inactive servers there is nothing to prefer, so the
   form starts empty rather than guessing. */
function readPairing(guildId) {
    const instance = readInstance(guildId);
    const serverList = instance.serverList || {};

    let serverId = null;

    if (instance.activeServer && serverList[instance.activeServer]) {
        serverId = instance.activeServer;
    }
    else {
        const ids = Object.keys(serverList);
        if (ids.length === 1) serverId = ids[0];
    }

    if (serverId === null) return null;

    const server = serverList[serverId];

    return {
        serverId: serverId,
        serverIp: server.serverIp || '',
        appPort: String(server.appPort ?? ''),
        steamId: String(server.steamId ?? ''),
        playerToken: String(server.playerToken ?? ''),
        title: server.title || '',
        description: server.description || '',
        img: server.img || '',
        url: server.url || '',
        makeActive: instance.activeServer === serverId
    };
}

/* Name of the server the bot connects to on startup, for the sidebar. Null when nothing is
   paired yet. With more than one Discord server the first active one wins; the panel shows
   a single bot process and has nowhere to put a second name. */
function readActiveServerTitle() {
    for (const guildId of listGuilds()) {
        let instance = null;

        try {
            instance = readInstance(guildId);
        }
        catch (error) {
            continue; /* Unreadable or half-written instance, try the next one. */
        }

        const active = instance.activeServer;
        const server = active && instance.serverList ? instance.serverList[active] : null;

        if (server && server.title) return server.title;
    }

    return null;
}

function isHttpUrl(value) {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    }
    catch (error) {
        return false;
    }
}

function validate(values) {
    const errors = [];

    const serverIp = String(values.serverIp ?? '').trim();
    const appPortRaw = String(values.appPort ?? '').trim();
    const steamId = String(values.steamId ?? '').trim();
    const playerTokenRaw = String(values.playerToken ?? '').trim();
    const title = String(values.title ?? '').trim();
    const description = String(values.description ?? '');
    const img = String(values.img ?? '').trim();
    const url = String(values.url ?? '').trim();

    if (serverIp === '') {
        errors.push('IP сервера не может быть пустым');
    }
    else if (/\s|\//.test(serverIp)) {
        errors.push('IP сервера не должен содержать пробелов и слэшей');
    }

    const appPort = Number(appPortRaw);

    if (!/^\d+$/.test(appPortRaw) || appPort < 1 || appPort > 65535) {
        errors.push('Порт Rust+ должен быть числом от 1 до 65535');
    }

    if (!new RegExp(`^\\d{${Constants.STEAMID64_LENGTH}}$`).test(steamId)) {
        errors.push(`Steam ID должен состоять из ${Constants.STEAMID64_LENGTH} цифр`);
    }

    const playerToken = Number(playerTokenRaw);

    if (!/^-?\d+$/.test(playerTokenRaw) || playerToken < PLAYER_TOKEN_MIN || playerToken > PLAYER_TOKEN_MAX) {
        errors.push('Player token должен быть целым числом (может быть отрицательным)');
    }

    if (title.length > Constants.EMBED_MAX_TITLE_CHARACTERS) {
        errors.push(`Название сервера длиннее ${Constants.EMBED_MAX_TITLE_CHARACTERS} символов`);
    }

    if (description.length > Constants.EMBED_MAX_DESCRIPTION_CHARACTERS) {
        errors.push(`Описание длиннее ${Constants.EMBED_MAX_DESCRIPTION_CHARACTERS} символов`);
    }

    if (img !== '' && !isHttpUrl(img)) {
        errors.push('Ссылка на картинку должна начинаться с http:// или https://');
    }

    if (url !== '' && !isHttpUrl(url)) {
        errors.push('Сайт сервера должен начинаться с http:// или https://');
    }

    return {
        ok: errors.length === 0,
        errors: errors,
        values: {
            serverIp: serverIp,
            appPort: appPort,
            steamId: steamId,
            playerToken: playerToken,
            /* Without a title the bot has nothing to look the server up on Battlemetrics
               with, and the server message in Discord would be nameless. */
            title: title === '' ? `${serverIp}:${appPortRaw}` : title,
            description: description,
            img: img === '' ? Constants.DEFAULT_SERVER_IMG : img.replace(/ /g, '%20'),
            url: url === '' ? Constants.DEFAULT_SERVER_URL : url.replace(/ /g, '%20'),
            makeActive: values.makeActive !== false
        }
    };
}

/* Creates or updates the entry for ip-port. `originalServerId` is the entry the form was
   opened on: when the ip or the port was edited the key changes, and the old entry is
   moved rather than left behind as a duplicate.

   Paired devices (switches, alarms, storage monitors) and everything else the bot
   accumulated for the server are carried over untouched, the same way the FCM path keeps
   them when a server is paired a second time. */
function writePairing(guildId, values, originalServerId) {
    const instance = readInstance(guildId);

    if (!instance.serverList) instance.serverList = {};
    if (!instance.serverListLite) instance.serverListLite = {};

    const serverId = `${values.serverIp}-${values.appPort}`;
    const previousId = originalServerId && instance.serverList[originalServerId] ? originalServerId : null;
    const previous = instance.serverList[serverId] || (previousId ? instance.serverList[previousId] : null);

    instance.serverList[serverId] = {
        title: values.title,
        serverIp: values.serverIp,
        appPort: values.appPort,
        steamId: values.steamId,
        playerToken: values.playerToken,
        description: values.description,
        img: values.img,
        url: values.url,
        notes: previous ? previous.notes : {},
        switches: previous ? previous.switches : {},
        alarms: previous ? previous.alarms : {},
        storageMonitors: previous ? previous.storageMonitors : {},
        markers: previous ? previous.markers : {},
        switchGroups: previous ? previous.switchGroups : {},
        customCameraGroups: previous && previous.customCameraGroups ? previous.customCameraGroups : {},
        /* The bot posts a fresh server message on startup, so any id from a previous run
           points at a message that is about to be cleared. */
        messageId: null,
        /* Left unset on purpose: the bot resolves it from the title on startup
           (DiscordBot.updateBattlemetricsInstances). */
        battlemetricsId: previous ? previous.battlemetricsId : null,
        connect: previous ? previous.connect : null,
        cargoShipEgressTimeMs: previous ? previous.cargoShipEgressTimeMs :
            Constants.DEFAULT_CARGO_SHIP_EGRESS_TIME_MS,
        oilRigLockedCrateUnlockTimeMs: previous ? previous.oilRigLockedCrateUnlockTimeMs :
            Constants.DEFAULT_OIL_RIG_LOCKED_CRATE_UNLOCK_TIME_MS,
        timeTillDay: previous ? previous.timeTillDay : null,
        timeTillNight: previous ? previous.timeTillNight : null
    };

    /* serverListLite can hold tokens of several team members for the same server, so the
       whole map is moved and only this player's entry is rewritten. */
    if (previousId && previousId !== serverId) {
        if (instance.serverListLite[previousId] && !instance.serverListLite[serverId]) {
            instance.serverListLite[serverId] = instance.serverListLite[previousId];
        }

        delete instance.serverList[previousId];
        delete instance.serverListLite[previousId];
    }

    if (!instance.serverListLite[serverId]) instance.serverListLite[serverId] = {};

    instance.serverListLite[serverId][values.steamId] = {
        serverIp: values.serverIp,
        appPort: values.appPort,
        steamId: values.steamId,
        playerToken: values.playerToken
    };

    if (values.makeActive) {
        instance.activeServer = serverId;
    }
    else if (instance.activeServer === serverId || (previousId && instance.activeServer === previousId)) {
        /* The server the panel just edited was the active one and the box is now
           unchecked, so nothing should be connected on the next start. */
        instance.activeServer = null;
    }

    writeInstance(guildId, instance);

    return serverId;
}

module.exports = {
    INSTANCES_DIR,
    listGuilds,
    readPairing,
    readActiveServerTitle,
    validate,
    writePairing
};
