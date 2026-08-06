/*
    Thin wrapper around the pm2 API used by the control panel.

    The bot runs inside the pm2 daemon rather than as a child of this server, so
    restarting or updating the panel does not take the bot down with it, and the same
    process can still be controlled over ssh with `pm2 stop rustplus-bot`.

    Log lines are collected from the pm2 bus into a ring buffer that is cleared every
    time the bot starts, so a client that connects (or reloads) only ever sees output
    from the current run.
*/

const Path = require('path');
const Pm2 = require('pm2');
const { EventEmitter } = require('events');

const ConfigStore = require('./config-store.js');
const ecosystem = require('../ecosystem.config.js');

const BOT_NAME = 'rustplus-bot';
const LOG_BUFFER_LIMIT = 2000;

/* The bot prints its Discord identity once it is logged in; that is the only place the
   name with discriminator is available. */
const LOGGED_IN_PATTERN = /LOGGED IN AS:\s*([^\s]+)/;

/* pm2 on Linux prefixes every logged line with its own ISO timestamp no matter what the
   `time` and `log_date_format` settings say. The bot already timestamps its output, so
   the prefix is stripped to keep the log window from showing the same moment twice. */
const PM2_TIMESTAMP_PATTERN = new RegExp('^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:?\\d{2})?: ', 'gm');

const botApp = ecosystem.apps.find(app => app.name === BOT_NAME);

if (!botApp) {
    throw new Error(`No "${BOT_NAME}" entry found in ecosystem.config.js`);
}

class BotManager extends EventEmitter {
    constructor() {
        super();

        this.connected = false;
        this.logBuffer = [];
        /* Set while a stop was requested from the panel, so an exit that follows can be
           reported as "stopped" instead of "crashed". */
        this.stopRequested = false;
        /* Whether the run that just ended was ended on purpose. Keeps the panel from
           showing pm2's exit code as a crash after a deliberate stop. */
        this.stoppedByUser = false;
        /* pm2 can emit more than one exit event for a single run; only the first one
           should produce a message. */
        this.exitReported = false;
        /* Discord identity of the last run, kept while the bot is stopped so the sidebar
           still has a name to show. */
        this.botName = null;
    }

    async connect() {
        await new Promise((resolve, reject) => {
            Pm2.connect(err => err ? reject(err) : resolve());
        });

        this.connected = true;
        await this.attachBus();
    }

    disconnect() {
        if (this.connected) {
            Pm2.disconnect();
            this.connected = false;
        }
    }

    /* Subscribe to the pm2 bus for live stdout/stderr and lifecycle events. The bus
       carries traffic for every pm2 process, so everything is filtered by name. */
    async attachBus() {
        const bus = await new Promise((resolve, reject) => {
            Pm2.launchBus((err, bus) => err ? reject(err) : resolve(bus));
        });

        bus.on('log:out', packet => {
            if (packet.process.name !== BOT_NAME) return;
            this.pushLog('out', packet.data);
        });

        bus.on('log:err', packet => {
            if (packet.process.name !== BOT_NAME) return;
            this.pushLog('err', packet.data);
        });

        bus.on('process:event', packet => {
            if (packet.process.name !== BOT_NAME) return;
            this.handleProcessEvent(packet);
        });

        this.bus = bus;
    }

    async handleProcessEvent(packet) {
        const event = packet.event;
        const status = packet.process.status;

        switch (event) {
            case 'start': {
                /* A fresh run begins: drop whatever the previous run left behind. */
                this.clearLogs();
                this.exitReported = false;
                this.stoppedByUser = false;
            } break;

            case 'online': {
                /* The event packet carries no pid, so it is read back from pm2. */
                const current = await this.getStatus().catch(() => null);
                const pid = current && current.pid ? current.pid : packet.process.pm_id;

                this.pushLog('sys', `Бот запущен, PID ${pid}`);
            } break;

            case 'exit': {
                if (this.exitReported) break;
                this.exitReported = true;

                if (this.stopRequested) {
                    this.stoppedByUser = true;
                    this.pushLog('sys', 'Бот остановлен');
                }
                else {
                    /* pm2 reports the exit code of a killed process as 1 on Windows, so
                       only an unrequested exit is worth showing a code for. */
                    this.stoppedByUser = false;
                    this.pushLog('sys', `Бот завершился сам, код выхода ${packet.process.exit_code}`);
                }

                this.stopRequested = false;
            } break;

            default: break;
        }

        this.emit('state', { event: event, status: status });
    }

    pushLog(stream, data) {
        let text = String(data);

        if (stream !== 'sys') text = text.replace(PM2_TIMESTAMP_PATTERN, '');

        const entry = { stream: stream, data: text };

        if (stream === 'out') this.detectBotName(entry.data);

        this.logBuffer.push(entry);

        if (this.logBuffer.length > LOG_BUFFER_LIMIT) {
            this.logBuffer.splice(0, this.logBuffer.length - LOG_BUFFER_LIMIT);
        }

        this.emit('log', entry);
    }

    detectBotName(text) {
        const match = LOGGED_IN_PATTERN.exec(text);

        if (!match) return;

        /* Log lines carry ANSI colour codes, which would otherwise end up in the name. */
        const name = match[1].replace(/\x1b\[[0-9;]*m/g, '').trim();

        if (name !== '' && name !== this.botName) {
            this.botName = name;
            this.emit('state', { event: 'identity', status: null });
        }
    }

    clearLogs() {
        this.logBuffer = [];
        this.emit('cleared');
    }

    getLogBuffer() {
        return this.logBuffer;
    }

    async describe() {
        const list = await new Promise((resolve, reject) => {
            Pm2.describe(BOT_NAME, (err, list) => err ? reject(err) : resolve(list || []));
        });

        return list.length > 0 ? list[0] : null;
    }

    /* Normalised state for the panel. `known: false` means pm2 has never been told
       about the bot in this daemon session, which is the state after a fresh boot. */
    async getStatus() {
        const proc = await this.describe();

        if (!proc) {
            return {
                known: false,
                running: false,
                status: 'stopped',
                stoppedByUser: false,
                botName: this.botName
            };
        }

        const env = proc.pm2_env || {};
        const monit = proc.monit || {};
        const running = env.status === 'online';

        return {
            known: true,
            running: running,
            stoppedByUser: this.stoppedByUser,
            botName: this.botName,
            status: env.status || 'unknown',
            pid: running ? proc.pid : null,
            uptime: running && env.pm_uptime ? Date.now() - env.pm_uptime : null,
            restarts: env.restart_time || 0,
            exitCode: typeof env.exit_code === 'number' ? env.exit_code : null,
            memory: running ? (monit.memory || 0) : 0,
            cpu: running ? (monit.cpu || 0) : 0
        };
    }

    async start() {
        const current = await this.getStatus();

        if (current.running) {
            return { ok: false, reason: 'already-running' };
        }

        /* A stopped or errored entry from an earlier run still carries the process
           config pm2 was given back then, so edits to ecosystem.config.js would be
           ignored. Dropping the entry first makes every start use the current config.
           Safe here because the bot is known not to be running. */
        if (current.known) {
            await new Promise((resolve, reject) => {
                Pm2.delete(BOT_NAME, err => err ? reject(err) : resolve());
            });
        }

        /* .env is read here rather than reused from the require above, so settings saved
           after the panel started are picked up by this run. */
        const app = Object.assign({}, botApp, {
            env: Object.assign({}, botApp.env, ConfigStore.getBotEnv())
        });

        await new Promise((resolve, reject) => {
            Pm2.start(app, err => err ? reject(err) : resolve());
        });

        return { ok: true };
    }

    async stop() {
        const current = await this.getStatus();

        if (!current.running) {
            return { ok: false, reason: 'not-running' };
        }

        this.stopRequested = true;

        try {
            await new Promise((resolve, reject) => {
                Pm2.stop(BOT_NAME, err => err ? reject(err) : resolve());
            });
        }
        catch (error) {
            this.stopRequested = false;
            throw error;
        }

        return { ok: true };
    }

    /* Deliberately a stop followed by a start instead of pm2.restart: restart would reuse
       the environment the process was originally created with, and the whole point of
       restarting from the settings tab is to pick up newly saved values. */
    async restart() {
        const current = await this.getStatus();

        if (current.running) {
            await this.stop();
        }

        return this.start();
    }
}

module.exports = { BotManager, BOT_NAME, LOG_BUFFER_LIMIT };
