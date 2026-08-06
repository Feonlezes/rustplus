/*
    Вход через Steam для панели управления.

    У Steam нет OAuth, есть только OpenID 2.0, и он отдаёт ровно одно - SteamID64. Ни роли,
    ни ника, ни аватара в ответе нет: роль панель берёт из списков в .env (см. auth.js), а ник
    с аватаром догружает отдельным запросом.

    Поток такой:

      1. buildAuthUrl() -> браузер уходит на steamcommunity.com/openid/login
      2. Steam возвращает браузер на return_to с набором openid.* полей
      3. verify() отправляет эти поля обратно Steam с mode=check_authentication

    Третий шаг обязателен. Поля приходят из браузера, то есть от кого угодно, и без проверки
    подписи у Steam вход подделывается тривиально.

    Зависимость только axios, он уже стоит для бота.
*/

const Axios = require('axios');
const Fs = require('fs');
const Path = require('path');

/* Последние удачно полученные ник и аватар по каждому SteamID. Публичный XML профиля лимитируется
   по IP и вполне может ответить 429 именно в момент входа, а Web API - оказаться без ключа: тогда
   панель покажет то, что знала раньше, вместо голого SteamID64. */
const CACHE_PATH = Path.join(__dirname, 'data', 'steam-profiles.json');

const OPENID_ENDPOINT = 'https://steamcommunity.com/openid/login';
const OPENID_NS = 'http://specs.openid.net/auth/2.0';

/* Steam сам решает, какой аккаунт вернуть, поэтому identity и claimed_id не указываются. */
const IDENTIFIER_SELECT = 'http://specs.openid.net/auth/2.0/identifier_select';

const CLAIMED_ID_PATTERN = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/;

const REQUEST_TIMEOUT_MS = 10000;

/* realm и return_to должны быть абсолютными и лежать на одном origin, иначе Steam откажет.
   return_to при этом обязан начинаться с realm. */
function normalizeBase(publicUrl) {
    return publicUrl.endsWith('/') ? publicUrl : `${publicUrl}/`;
}

function returnPath(base) {
    return `${base}auth/steam/return`;
}

function buildAuthUrl(publicUrl, state) {
    const base = normalizeBase(publicUrl);

    const params = new URLSearchParams({
        'openid.ns': OPENID_NS,
        'openid.mode': 'checkid_setup',
        'openid.return_to': `${returnPath(base)}?state=${encodeURIComponent(state)}`,
        'openid.realm': base,
        'openid.identity': IDENTIFIER_SELECT,
        'openid.claimed_id': IDENTIFIER_SELECT
    });

    return `${OPENID_ENDPOINT}?${params.toString()}`;
}

/* Список полей, которые Steam подписал. Всё, чего в нём нет, подписью не защищено и доверять
   этому нельзя: иначе можно было бы прислать корректную подпись по безобидному набору полей и
   дописать к ней чужой claimed_id. */
function signedFields(query) {
    const signed = query['openid.signed'];

    return typeof signed === 'string' ? signed.split(',').map(field => field.trim()) : [];
}

/* SteamID64 из проверенного ответа, либо null. Ошибки внутрь не пробрасываются: любой сбой для
   вызывающего означает просто неудачный вход. */
async function verify(query) {
    if (query['openid.mode'] !== 'id_res') return null;

    const claimedId = query['openid.claimed_id'];
    const match = typeof claimedId === 'string' ? CLAIMED_ID_PATTERN.exec(claimedId) : null;

    if (!match) return null;

    const signed = signedFields(query);

    if (!signed.includes('claimed_id') || !signed.includes('identity')) return null;

    const form = new URLSearchParams();

    for (const [key, value] of Object.entries(query)) {
        if (!key.startsWith('openid.') || typeof value !== 'string') continue;

        form.append(key, key === 'openid.mode' ? 'check_authentication' : value);
    }

    /* mode в запросе мог и отсутствовать, тогда его надо добавить самим. */
    if (!form.has('openid.mode')) form.append('openid.mode', 'check_authentication');

    let body = '';

    try {
        const response = await Axios.post(OPENID_ENDPOINT, form.toString(), {
            timeout: REQUEST_TIMEOUT_MS,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            responseType: 'text'
        });

        body = String(response.data);
    }
    catch (error) {
        return null;
    }

    return /is_valid\s*:\s*true/i.test(body) ? match[1] : null;
}

function cdata(xml, tag) {
    const match = new RegExp(`<${tag}><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`).exec(xml);

    return match ? match[1].trim() : null;
}

function readCache() {
    try {
        return JSON.parse(Fs.readFileSync(CACHE_PATH, 'utf8'));
    }
    catch (error) {
        return {};
    }
}

function writeCache(cache) {
    try {
        Fs.mkdirSync(Path.dirname(CACHE_PATH), { recursive: true });
        Fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
    }
    catch (error) {
        /* Кеш - удобство, а не условие входа. */
    }
}

/* Почему именно не получилось - иначе на странице просто молча окажется SteamID64 вместо ника. */
function warn(source, error) {
    const status = error.response ? ` (HTTP ${error.response.status})` : '';

    console.warn(`Steam: не удалось получить профиль через ${source}${status}: ${error.message}`);
}

/* Ник и аватар. С ключом Steam Web API идёт официальный GetPlayerSummaries, без ключа - публичный
   XML профиля, который отдаёт то же самое и ключа не требует, но лимитируется по IP. */
async function fetchFromSteam(steamId, apiKey) {
    if (apiKey) {
        try {
            const response = await Axios.get('https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/', {
                timeout: REQUEST_TIMEOUT_MS,
                params: { key: apiKey, steamids: steamId }
            });

            const players = response.data && response.data.response ? response.data.response.players : null;
            const player = Array.isArray(players) && players.length > 0 ? players[0] : null;

            if (player) {
                return {
                    displayName: player.personaname || null,
                    avatar: player.avatarmedium || player.avatar || null
                };
            }
        }
        catch (error) {
            /* Ключ может быть отозван или Steam недоступен - падаем в вариант без ключа. */
            warn('Steam Web API', error);
        }
    }

    try {
        const response = await Axios.get(`https://steamcommunity.com/profiles/${steamId}/`, {
            timeout: REQUEST_TIMEOUT_MS,
            params: { xml: 1 },
            responseType: 'text'
        });

        const xml = String(response.data);

        return {
            displayName: cdata(xml, 'steamID'),
            avatar: cdata(xml, 'avatarMedium') || cdata(xml, 'avatarIcon')
        };
    }
    catch (error) {
        /* 429 здесь обычное дело: лимит общий на весь IP, и хватает пары входов подряд. */
        warn('публичный профиль Steam', error);

        return { displayName: null, avatar: null };
    }
}

/* Свежие данные, если Steam ответил, иначе последние известные, иначе ничего - и тогда панель
   покажет SteamID64. */
async function fetchProfile(steamId, apiKey) {
    const fresh = await fetchFromSteam(steamId, apiKey);
    const cache = readCache();

    if (fresh.displayName || fresh.avatar) {
        cache[steamId] = { displayName: fresh.displayName, avatar: fresh.avatar };
        writeCache(cache);

        return fresh;
    }

    if (cache[steamId]) {
        console.warn(`Steam: беру ник и аватар из кеша для ${steamId}`);

        return cache[steamId];
    }

    return fresh;
}

module.exports = {
    OPENID_ENDPOINT,
    buildAuthUrl,
    verify,
    fetchProfile
};
