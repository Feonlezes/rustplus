/*
    Panel frontend: sidebar with bot identity and controls, tabbed content with the log
    window, notifications and bot settings.

    What is on the page depends on the role the session was opened with: a plain user gets
    the log window and the start, stop and restart buttons, an admin also gets the settings
    tab and the Rust+ pairing dialog. Hiding is cosmetic - the routes behind both are admin
    only on the server as well.

    All requests are built from BASE rather than from an absolute path, because in
    production the panel is served under a secret prefix such as /rustplus-panel/.
*/

/* "/rustplus-panel/" -> "/rustplus-panel/", "/" -> "/" */
const BASE = location.pathname.replace(/[^/]*$/, '');

const WS_URL = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + BASE + 'ws';

const els = {
    dot: document.getElementById('dot'),
    botName: document.getElementById('bot-name'),
    serverName: document.getElementById('server-name'),
    state: document.getElementById('state'),
    metrics: document.getElementById('metrics'),
    toggle: document.getElementById('btn-toggle'),
    restart: document.getElementById('btn-restart'),
    pairingOpen: document.getElementById('btn-pairing'),
    pairingModal: document.getElementById('pairing-modal'),
    pairingForm: document.getElementById('pairing-form'),
    pairingBody: document.getElementById('pairing-body'),
    pairingEmpty: document.getElementById('pairing-empty'),
    pairingGuildField: document.getElementById('pairing-guild-field'),
    pairingSave: document.getElementById('btn-pairing-save'),
    pairingNote: document.getElementById('pairing-note'),
    pairingFields: {
        guildId: document.getElementById('p-guildId'),
        serverIp: document.getElementById('p-serverIp'),
        appPort: document.getElementById('p-appPort'),
        steamId: document.getElementById('p-steamId'),
        playerToken: document.getElementById('p-playerToken'),
        title: document.getElementById('p-title'),
        description: document.getElementById('p-description'),
        img: document.getElementById('p-img'),
        url: document.getElementById('p-url'),
        makeActive: document.getElementById('p-makeActive')
    },
    settingsTab: document.getElementById('tab-settings'),
    sessionUser: document.getElementById('session-user'),
    sessionAvatar: document.getElementById('session-avatar'),
    allowedInput: document.getElementById('allowed-input'),
    allowedAdd: document.getElementById('btn-allowed-add'),
    allowedList: document.getElementById('allowed-list'),
    allowedEmpty: document.getElementById('allowed-empty'),
    logout: document.getElementById('btn-logout'),
    clear: document.getElementById('btn-clear'),
    logNote: document.getElementById('log-note'),
    toasts: document.getElementById('toasts'),
    form: document.getElementById('settings-form'),
    save: document.getElementById('btn-save'),
    cancel: document.getElementById('btn-cancel'),
    settingsNote: document.getElementById('settings-note'),
    restartHint: document.getElementById('restart-hint'),
    restartNow: document.getElementById('btn-restart-now'),
    fields: {
        username: document.getElementById('f-username'),
        clientId: document.getElementById('f-clientId'),
        token: document.getElementById('f-token')
    }
};

/* Last status pushed by the server, so handlers can act on current state. */
let lastStatus = { running: false, status: 'unknown' };
/* Settings as they are stored on the server; Cancel reverts the form to these. */
let savedSettings = { username: '', clientId: '', token: '' };
/* Who is logged in, filled by loadSession() before anything else runs. */
let session = { username: '', role: 'user' };

/* --- terminal --- */

const term = new Terminal({
    convertEol: true,
    scrollback: 5000,
    fontSize: 15,
    fontFamily: 'Consolas, "Cascadia Mono", "DejaVu Sans Mono", monospace',
    theme: {
        background: '#14161a',
        foreground: '#dfe3ea',
        cursor: '#14161a'
    }
});

const fitAddon = new FitAddon.FitAddon();
term.loadAddon(fitAddon);
term.open(document.getElementById('terminal'));
fitAddon.fit();

window.addEventListener('resize', () => fitAddon.fit());

function writeEntry(entry) {
    if (entry.stream === 'sys') {
        /* Panel's own messages, dimmed so they stand apart from bot output. */
        term.write(`\x1b[90m--- ${entry.data}\x1b[0m\r\n`);
        return;
    }

    term.write(entry.data);
}

/* --- tabs --- */

const tabs = Array.from(document.querySelectorAll('.tab'));
const panels = Array.from(document.querySelectorAll('.panel'));

function activateTab(name) {
    tabs.forEach(tab => tab.classList.toggle('is-active', tab.dataset.tab === name));
    panels.forEach(panel => panel.classList.toggle('is-active', panel.dataset.panel === name));

    /* xterm cannot measure itself while hidden, so it is refitted on the way back. */
    if (name === 'logs') fitAddon.fit();
}

tabs.forEach(tab => tab.addEventListener('click', () => activateTab(tab.dataset.tab)));

/* --- toasts --- */

const TOAST_LIFETIME_MS = 4000;
const TOAST_EXIT_MS = 220; /* Keep in sync with the transition in style.css. */

/* Fades and slides the toast out while collapsing its height to zero, which is what pulls
   everything below it upwards. The height has to be pinned to a number first: a transition
   cannot animate from `none`. */
function dismissToast(element) {
    if (element.dataset.leaving === '1') return;

    element.dataset.leaving = '1';
    element.style.maxHeight = `${element.scrollHeight}px`;

    requestAnimationFrame(() => {
        element.classList.add('is-out');
        element.style.maxHeight = '0px';
    });

    setTimeout(() => element.remove(), TOAST_EXIT_MS + 40);
}

function toast(message) {
    const element = document.createElement('div');
    element.className = 'toast';
    element.textContent = message;

    const progress = document.createElement('div');
    progress.className = 'toast-progress';
    progress.style.animationDuration = `${TOAST_LIFETIME_MS}ms`;
    element.appendChild(progress);

    /* Newest at the bottom of the stack. */
    els.toasts.appendChild(element);

    /* One frame as the starting state, otherwise the browser has nothing to animate from. */
    requestAnimationFrame(() => element.classList.add('is-in'));

    setTimeout(() => dismissToast(element), TOAST_LIFETIME_MS);
}

/* --- status rendering --- */

function formatUptime(ms) {
    const total = Math.floor(ms / 1000);
    const d = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = n => String(n).padStart(2, '0');

    return (d > 0 ? `${d}д ` : '') + `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function formatMemory(bytes) {
    return `${(bytes / 1024 / 1024).toFixed(0)} МБ`;
}

const STATE_LABEL = {
    online: 'работает',
    stopped: 'остановлен',
    stopping: 'останавливается',
    launching: 'запускается',
    errored: 'ошибка',
    unknown: 'неизвестно'
};

function renderStatus(status) {
    lastStatus = status;

    const running = status.running;
    const transitioning = status.status === 'launching' || status.status === 'stopping';

    /* The Discord identity is only known once the bot has logged in at least once;
       until then the configured bot name stands in. It comes from the settings form for an
       admin and from the session for everyone else. */
    els.botName.textContent = status.botName || savedSettings.username || session.botUsername || 'rustplusplus';
    els.state.textContent = STATE_LABEL[status.status] || status.status;

    /* Nothing is paired yet, so there is no name to show and the line stays out of the
       layout rather than sitting there empty. */
    els.serverName.textContent = status.serverTitle || '';
    els.serverName.hidden = !status.serverTitle;

    els.dot.className = 'dot ' + (running ? 'on'
        : status.status === 'errored' ? 'err'
        : transitioning ? 'wait'
        : 'off');

    const lines = [];

    if (running) {
        lines.push(`PID ${status.pid}`);
        if (status.uptime !== null) lines.push(formatUptime(status.uptime));
        lines.push(formatMemory(status.memory) + (status.cpu ? `   ${status.cpu}% CPU` : ''));
    }
    else if (status.known && status.exitCode !== null && !status.stoppedByUser) {
        lines.push(`код выхода ${status.exitCode}`);
    }

    els.metrics.textContent = lines.join('\n');

    els.toggle.textContent = running ? 'Остановить' : 'Запустить';
    els.toggle.classList.toggle('btn-danger', running);
    els.toggle.classList.toggle('btn-primary', !running);
    els.toggle.disabled = transitioning;
    els.restart.disabled = !running;
    els.restartNow.disabled = !running;

    /* Saving a pairing restarts a running bot, and the button says so. Skipped while a
       save is in flight so its own progress note is not overwritten. */
    if (!els.pairingModal.hidden && !els.pairingSave.disabled) refreshPairingSaveLabel();
}

function setDisconnected() {
    els.dot.className = 'dot err';
    els.state.textContent = 'нет связи с панелью';
    els.metrics.textContent = '';
    els.toggle.disabled = true;
    els.restart.disabled = true;
}

/* --- bot control --- */

async function call(action) {
    const buttons = [els.toggle, els.restart, els.restartNow];
    const before = buttons.map(b => b.disabled);

    buttons.forEach(b => b.disabled = true);

    try {
        const res = await fetch(BASE + 'api/' + action, { method: 'POST' });
        const body = await res.json().catch(() => ({}));

        if (!res.ok) {
            toast(body.error || `Не удалось выполнить: ${action}`);
            buttons.forEach((b, i) => b.disabled = before[i]);
            return false;
        }

        if (body.status) renderStatus(body.status);
        return true;
    }
    catch (error) {
        toast(`Панель недоступна: ${error.message}`);
        buttons.forEach((b, i) => b.disabled = before[i]);
        return false;
    }
}

els.toggle.addEventListener('click', () => call(lastStatus.running ? 'stop' : 'start'));
els.restart.addEventListener('click', () => call('restart'));
els.clear.addEventListener('click', () => term.reset());

els.restartNow.addEventListener('click', async () => {
    const ok = await call('restart');

    if (ok) {
        els.restartHint.hidden = true;
        toast('Бот перезапущен с новыми настройками');
    }
});

/* --- settings --- */

function formValues() {
    return {
        username: els.fields.username.value.trim(),
        clientId: els.fields.clientId.value.trim(),
        token: els.fields.token.value.trim()
    };
}

function isDirty() {
    const current = formValues();

    return Object.keys(savedSettings).some(key => current[key] !== savedSettings[key]);
}

function refreshDirtyState() {
    const dirty = isDirty();

    els.save.disabled = !dirty;
    els.cancel.disabled = !dirty;
    els.settingsNote.textContent = dirty ? 'Есть несохранённые изменения' : '';
}

function fillForm(settings) {
    savedSettings = {
        username: settings.username || '',
        clientId: settings.clientId || '',
        token: settings.token || ''
    };

    Object.keys(els.fields).forEach(key => els.fields[key].value = savedSettings[key]);
    refreshDirtyState();

    /* The sidebar falls back to this name while the bot has never logged in. */
    if (!lastStatus.botName) {
        els.botName.textContent = savedSettings.username || 'rustplusplus';
    }
}

async function loadSettings() {
    try {
        const res = await fetch(BASE + 'api/config');

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        fillForm(await res.json());
    }
    catch (error) {
        toast(`Не удалось загрузить настройки: ${error.message}`);
    }
}

Object.values(els.fields).forEach(input => {
    input.addEventListener('input', refreshDirtyState);
});

els.form.addEventListener('submit', async event => {
    event.preventDefault();

    els.save.disabled = true;
    els.cancel.disabled = true;

    try {
        const res = await fetch(BASE + 'api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formValues())
        });

        const body = await res.json().catch(() => ({}));

        if (!res.ok) {
            toast(body.error || 'Не удалось сохранить настройки');
            refreshDirtyState();
            return;
        }

        fillForm(body.settings);
        els.restartHint.hidden = !body.restartNeeded;
        toast(body.restartNeeded
            ? 'Сохранено, требуется перезапуск бота'
            : 'Настройки сохранены');
    }
    catch (error) {
        toast(`Не удалось сохранить: ${error.message}`);
        refreshDirtyState();
    }
});

els.allowedAdd.addEventListener('click', addAllowedUser);

els.allowedInput.addEventListener('keydown', event => {
    /* Поле лежит вне формы настроек, поэтому Enter здесь ничего не отправляет сам. */
    if (event.key === 'Enter') {
        event.preventDefault();
        addAllowedUser();
    }
});

els.cancel.addEventListener('click', () => {
    Object.keys(els.fields).forEach(key => els.fields[key].value = savedSettings[key]);
    refreshDirtyState();
});

/* Eye toggles between a masked and a readable field. */
document.querySelectorAll('[data-reveal]').forEach(button => {
    button.addEventListener('click', () => {
        const input = document.getElementById(button.dataset.reveal);
        const revealed = input.type === 'text';

        input.type = revealed ? 'password' : 'text';
        button.classList.toggle('is-on', !revealed);
        button.title = revealed ? 'Показать значение' : 'Скрыть значение';
    });
});

document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', async () => {
        const input = document.getElementById(button.dataset.copy);

        if (input.value === '') {
            toast('Поле пустое, копировать нечего');
            return;
        }

        try {
            await navigator.clipboard.writeText(input.value);
            toast('Скопировано в буфер обмена');
        }
        catch (error) {
            /* clipboard API needs a secure context; selecting the text is the fallback. */
            const wasMasked = input.type === 'password';

            input.type = 'text';
            input.select();

            const copied = document.execCommand && document.execCommand('copy');

            if (wasMasked) input.type = 'password';

            toast(copied ? 'Скопировано в буфер обмена' : 'Скопировать не удалось');
        }
    });
});

/* --- разрешенные пользователи --- */

/* Список SteamID, которым разрешён вход под ролью пользователя. Хранится в .env, правится только
   администратором. Сохраняется целиком при каждом изменении: список короткий, а отдельные
   маршруты на добавление и удаление ничего бы не упростили. */
let allowedSteamIds = [];

function renderAllowedUsers() {
    els.allowedList.innerHTML = '';
    els.allowedEmpty.hidden = allowedSteamIds.length > 0;

    for (const steamId of allowedSteamIds) {
        const item = document.createElement('li');
        item.className = 'allowed-item';

        const label = document.createElement('a');
        label.className = 'allowed-id';
        label.href = `https://steamcommunity.com/profiles/${steamId}`;
        label.target = '_blank';
        label.rel = 'noreferrer noopener';
        label.textContent = steamId;

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'btn btn-ghost';
        remove.textContent = 'Убрать';
        remove.addEventListener('click', () => saveAllowedUsers(allowedSteamIds.filter(id => id !== steamId)));

        item.appendChild(label);
        item.appendChild(remove);
        els.allowedList.appendChild(item);
    }
}

async function loadAllowedUsers() {
    try {
        const res = await fetch(BASE + 'api/allowed-users');

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        allowedSteamIds = (await res.json()).steamIds || [];
        renderAllowedUsers();
    }
    catch (error) {
        toast(`Не удалось загрузить список пользователей: ${error.message}`);
    }
}

async function saveAllowedUsers(steamIds) {
    els.allowedAdd.disabled = true;

    try {
        const res = await fetch(BASE + 'api/allowed-users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ steamIds: steamIds })
        });

        const body = await res.json().catch(() => ({}));

        if (!res.ok) {
            toast(body.error || 'Не удалось сохранить список');
            return false;
        }

        allowedSteamIds = body.steamIds || [];
        renderAllowedUsers();
        toast('Список пользователей сохранён');

        return true;
    }
    catch (error) {
        toast(`Не удалось сохранить: ${error.message}`);
        return false;
    }
    finally {
        els.allowedAdd.disabled = false;
    }
}

async function addAllowedUser() {
    const steamId = els.allowedInput.value.trim();

    if (!/^\d{17}$/.test(steamId)) {
        toast('Steam ID должен состоять из 17 цифр');
        return;
    }

    if (allowedSteamIds.includes(steamId)) {
        toast('Этот Steam ID уже в списке');
        return;
    }

    if (await saveAllowedUsers(allowedSteamIds.concat([steamId]))) {
        els.allowedInput.value = '';
    }
}

/* --- pairing --- */

/* Key of the serverList entry the form was opened on. Sent back on save so the server can
   move the entry instead of leaving a duplicate when the ip or the port was edited. */
let pairingServerId = null;

const PAIRING_TEXT_FIELDS = ['serverIp', 'appPort', 'steamId', 'playerToken', 'title', 'description', 'img', 'url'];

const PAIRING_DEFAULTS = {
    serverIp: '',
    appPort: '28082',
    steamId: '',
    playerToken: '',
    title: '',
    description: '',
    img: '',
    url: ''
};

/* Writing the instance file underneath a running bot would be lost, so the server stops it
   around the write. The button says so instead of surprising anyone. */
function refreshPairingSaveLabel() {
    els.pairingSave.textContent = lastStatus.running ? 'Сохранить и перезапустить' : 'Сохранить';
    els.pairingNote.textContent = lastStatus.running ? 'Бот будет перезапущен' : '';
}

function fillPairing(data) {
    const guilds = data.guilds || [];

    els.pairingBody.hidden = guilds.length === 0;
    els.pairingEmpty.hidden = guilds.length > 0;
    els.pairingSave.disabled = guilds.length === 0;

    /* With a single Discord server there is nothing to choose between. */
    els.pairingGuildField.hidden = guilds.length < 2;
    els.pairingFields.guildId.innerHTML = '';

    for (const guildId of guilds) {
        const option = document.createElement('option');

        option.value = guildId;
        option.textContent = guildId;
        option.selected = guildId === data.guildId;

        els.pairingFields.guildId.appendChild(option);
    }

    const server = data.server;

    pairingServerId = server ? server.serverId : null;

    PAIRING_TEXT_FIELDS.forEach(key => {
        els.pairingFields[key].value = server ? (server[key] || '') : PAIRING_DEFAULTS[key];
    });

    els.pairingFields.makeActive.checked = server ? server.makeActive : true;

    refreshPairingSaveLabel();
}

async function loadPairing(guildId) {
    const query = guildId === undefined ? '' : `?guildId=${encodeURIComponent(guildId)}`;
    const res = await fetch(BASE + 'api/pairing' + query);

    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
    }

    fillPairing(await res.json());
}

function closePairing() {
    els.pairingModal.hidden = true;
}

els.pairingOpen.addEventListener('click', async () => {
    try {
        await loadPairing();
        els.pairingModal.hidden = false;
        els.pairingFields.serverIp.focus();
    }
    catch (error) {
        toast(`Не удалось загрузить настройки подключения: ${error.message}`);
    }
});

/* Switching the Discord server reloads the form: every server has its own pairing. */
els.pairingFields.guildId.addEventListener('change', async event => {
    try {
        await loadPairing(event.target.value);
    }
    catch (error) {
        toast(`Не удалось загрузить настройки подключения: ${error.message}`);
    }
});

document.querySelectorAll('[data-pairing-close]').forEach(element => {
    element.addEventListener('click', closePairing);
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !els.pairingModal.hidden) closePairing();
});

els.pairingForm.addEventListener('submit', async event => {
    event.preventDefault();

    const payload = {
        guildId: els.pairingFields.guildId.value,
        originalServerId: pairingServerId,
        makeActive: els.pairingFields.makeActive.checked
    };

    PAIRING_TEXT_FIELDS.forEach(key => payload[key] = els.pairingFields[key].value);

    els.pairingSave.disabled = true;
    els.pairingNote.textContent = lastStatus.running ? 'Перезапуск бота...' : 'Сохранение...';

    try {
        const res = await fetch(BASE + 'api/pairing', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const body = await res.json().catch(() => ({}));

        if (!res.ok) {
            toast(body.error || 'Не удалось сохранить подключение');
            els.pairingSave.disabled = false;
            refreshPairingSaveLabel();
            return;
        }

        if (body.status) renderStatus(body.status);

        pairingServerId = body.server ? body.server.serverId : null;

        els.pairingSave.disabled = false;
        closePairing();
        toast(body.restarted
            ? 'Подключение сохранено, бот перезапущен'
            : 'Подключение сохранено');
    }
    catch (error) {
        toast(`Не удалось сохранить: ${error.message}`);
        els.pairingSave.disabled = false;
        refreshPairingSaveLabel();
    }
});

/* --- websocket --- */

let socket = null;
let reconnectDelay = 1000;

function connect() {
    socket = new WebSocket(WS_URL);

    socket.addEventListener('open', () => {
        reconnectDelay = 1000;
    });

    socket.addEventListener('message', event => {
        const message = JSON.parse(event.data);

        switch (message.type) {
            case 'history': {
                term.reset();
                message.entries.forEach(writeEntry);
                els.logNote.textContent = message.entries.length === 0
                    ? 'Логи появятся после запуска бота'
                    : '';
            } break;

            case 'log': {
                writeEntry(message.entry);
                els.logNote.textContent = '';
            } break;

            case 'cleared': {
                term.reset();
            } break;

            case 'status': {
                renderStatus(message.status);
            } break;
        }
    });

    socket.addEventListener('close', async () => {
        setDisconnected();

        /* An expired session refuses the upgrade too, and retrying would leave the panel
           looking permanently offline instead of asking for a login. */
        try {
            const res = await fetch(BASE + 'api/me');

            if (res.status === 401) {
                goToLogin();
                return;
            }
        }
        catch (error) {
            /* Panel is genuinely down; fall through to the usual retry. */
        }

        setTimeout(connect, reconnectDelay);
        reconnectDelay = Math.min(reconnectDelay * 2, 15000);
    });
}

/* --- session --- */

const ROLE_LABEL = {
    admin: 'администратор',
    user: 'пользователь'
};

function goToLogin() {
    location.replace(BASE + 'login.html');
}

/* Removes the parts a plain user has no access to instead of only hiding them, so a
   stray click cannot reach a route that would answer with 403 anyway. */
function applyRole() {
    /* Роль в сайдбаре не подписывается: она и так видна по тому, есть ли вкладка настроек и кнопка
       пейринга. Длинный ник обрезается, полный остаётся во всплывающей подсказке. */
    els.sessionUser.textContent = session.username;
    els.sessionUser.title = `${session.username} - ${ROLE_LABEL[session.role] || session.role}`;

    /* Аватар есть только у входа через Steam. Картинка приходит с серверов Steam, поэтому в
       изолированной сети она может не загрузиться - тогда просто убираем её. */
    if (session.avatar) {
        els.sessionAvatar.src = session.avatar;
        els.sessionAvatar.hidden = false;
        els.sessionAvatar.addEventListener('error', () => els.sessionAvatar.hidden = true, { once: true });
    }

    /* Stands in until the bot logs in and reports its Discord identity. Admins get the
       same name from the settings form, a plain user has no access to that. */
    if (!lastStatus.botName && session.botUsername) {
        els.botName.textContent = session.botUsername;
    }

    if (session.role === 'admin') return;

    els.settingsTab.remove();
    els.pairingOpen.remove();
    els.pairingModal.remove();
    document.querySelector('.panel[data-panel="settings"]').remove();
}

async function loadSession() {
    const res = await fetch(BASE + 'api/me');

    /* The cookie is gone or expired, and every other request would fail the same way. */
    if (res.status === 401) {
        goToLogin();
        return false;
    }

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    session = await res.json();
    applyRole();

    return true;
}

els.logout.addEventListener('click', async () => {
    els.logout.disabled = true;

    try {
        await fetch(BASE + 'api/logout', { method: 'POST' });
    }
    catch (error) {
        /* Ignored: the cookie may already be gone, and the login page is where this ends
           up either way. */
    }

    goToLogin();
});

async function main() {
    try {
        if (!await loadSession()) return;
    }
    catch (error) {
        toast(`Не удалось определить пользователя: ${error.message}`);
        return;
    }

    if (session.role === 'admin') {
        loadSettings();
        loadAllowedUsers();
    }

    connect();
}

main();
