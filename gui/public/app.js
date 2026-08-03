/*
    Panel frontend: sidebar with bot identity and controls, tabbed content with the log
    window, notifications and bot settings.

    All requests are built from BASE rather than from an absolute path, because in
    production the panel is served under a secret prefix such as /rustplus-panel/.
*/

/* "/rustplus-panel/" -> "/rustplus-panel/", "/" -> "/" */
const BASE = location.pathname.replace(/[^/]*$/, '');

const WS_URL = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + BASE + 'ws';

const els = {
    dot: document.getElementById('dot'),
    botName: document.getElementById('bot-name'),
    state: document.getElementById('state'),
    metrics: document.getElementById('metrics'),
    toggle: document.getElementById('btn-toggle'),
    restart: document.getElementById('btn-restart'),
    clear: document.getElementById('btn-clear'),
    logNote: document.getElementById('log-note'),
    toast: document.getElementById('toast'),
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

/* --- toast --- */

let toastTimer = null;

function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 4000);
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
       until then the configured bot name stands in. */
    els.botName.textContent = status.botName || savedSettings.username || 'rustplusplus';
    els.state.textContent = STATE_LABEL[status.status] || status.status;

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

    socket.addEventListener('close', () => {
        setDisconnected();

        setTimeout(connect, reconnectDelay);
        reconnectDelay = Math.min(reconnectDelay * 2, 15000);
    });
}

loadSettings();
connect();
