/*
    pm2 process definitions for rustplusplus and its web control panel.

    Two processes are defined:

      rustplus-bot   The Discord bot itself. Started and stopped on demand from the
                     panel, never automatically: autorestart is off so a crash leaves
                     the process stopped and visible in the log window.

      rustplus-gui   The control panel. Meant to stay up permanently, so it does
                     autorestart. On the server this one is registered with
                     `pm2 save` + `pm2 startup` to come back after a reboot.

    gui/bot-manager.js imports this file and hands the rustplus-bot entry straight to
    the pm2 API, so the definition lives in exactly one place.
*/

const Path = require('path');

const ConfigStore = require('./gui/config-store.js');

const ROOT = __dirname;

/* ts-node is invoked directly instead of through `npm start`. Going through npm would
   put a shell wrapper between pm2 and the bot, which makes the reported pid and status
   describe the wrapper rather than the process we want to control. */
const TS_NODE_BIN = Path.join(ROOT, 'node_modules', 'ts-node', 'dist', 'bin.js');

const botApp = {
    name: 'rustplus-bot',
    script: TS_NODE_BIN,
    /* `ts-node .` (what `npm start` runs) resolves the entry point from package.json,
       but pm2 rewrites a bare '.' argument and ts-node then looks for a module named
       after the project directory. The entry file is named explicitly instead. */
    args: 'index.ts',
    cwd: ROOT,
    interpreter: 'node',
    autorestart: false,
    watch: false,
    kill_timeout: 10000,
    env: Object.assign({
        /* The colors library strips ANSI escapes when stdout is not a TTY, and under pm2
           it never is. Without this the log window would be monochrome. */
        FORCE_COLOR: '1'
    },
    /* Bot name, client id and token as saved from the panel's settings tab. Read again
       on every start by gui/bot-manager.js, so a save takes effect on the next run. */
    ConfigStore.getBotEnv()),
    out_file: Path.join(ROOT, 'logs', 'pm2-bot-out.log'),
    error_file: Path.join(ROOT, 'logs', 'pm2-bot-error.log'),
    merge_logs: true,
    time: false
};

const guiApp = {
    name: 'rustplus-gui',
    script: Path.join(ROOT, 'gui', 'server.js'),
    cwd: ROOT,
    autorestart: true,
    watch: false,
    env: {
        GUI_HOST: '127.0.0.1',
        GUI_PORT: '3000'
    },
    out_file: Path.join(ROOT, 'logs', 'pm2-gui-out.log'),
    error_file: Path.join(ROOT, 'logs', 'pm2-gui-error.log'),
    merge_logs: true,
    time: true
};

module.exports = {
    apps: [botApp, guiApp]
};
