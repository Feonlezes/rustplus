# Web Panel Documentation

The web panel is a small local web interface for running the bot. It replaces the need to
keep a terminal open: the bot is started and stopped with a button, and its console output
is streamed live into the browser.

<br>

## Starting the panel

The panel ships with the repository and its dependencies are installed by the regular
`npm install`. From the repository root run:

    $ npm run gui

Then open [**http://localhost:3000**](http://localhost:3000) in a browser.

Then log in - see [**Accounts and roles**](#accounts-and-roles) below.

The panel listens on `127.0.0.1` only. Two environment variables change that:

Variable   | Default     | Note
---------- | ----------- | ----
`GUI_HOST` | `127.0.0.1` | Set to `0.0.0.0` to reach the panel from another device. Do this only on a network you trust: the login below is the panel's own, not a replacement for keeping it off the open internet.
`GUI_PORT` | `3000`      | Port the panel listens on.

<br>

## Accounts and roles

The panel has two accounts, and everything except the login page itself is behind them -
the WebSocket that carries the log stream included.

Role    | Logs | Start, stop, restart | Settings tab | Rust+ pairing
------- | ---- | -------------------- | ------------ | -------------
`admin` | yes  | yes                  | yes          | yes
`user`  | yes  | yes                  | no           | no

What a plain user cannot use is removed from the page, but that is only cosmetic: the four
routes behind the settings tab and the pairing dialog answer `403` for a user session no
matter how the request is made. The settings route matters most - it hands back the Discord
token in the clear so the form can reveal and copy it.

Names and passwords live in `.env` next to the Discord token, and are written there with
these defaults the first time the panel starts:

Variable             | Default
-------------------- | -------
`GUI_ADMIN_USERNAME` | `admin`
`GUI_ADMIN_PASSWORD` | `admin123321444`
`GUI_USER_USERNAME`  | `user`
`GUI_USER_PASSWORD`  | `user123444`
`GUI_SESSION_SECRET` | 32 random bytes, generated once

Change a password by editing `.env` and restarting the panel. Existing values are never
overwritten on startup, so the change sticks. `.env` is in `.gitignore`, which keeps the
passwords out of version control - **change them before exposing the panel to anything
wider than localhost**, since the defaults are in this file and in the repository.

A session is a cookie signed with `GUI_SESSION_SECRET` and valid for 30 days. There is no
server-side session list on purpose: the panel autorestarts under pm2, and in-memory
sessions would sign everyone out every time. Consequences worth knowing:

* Changing a password invalidates nothing by itself - but renaming the account does, and so
  does replacing `GUI_SESSION_SECRET`, which is the way to force everyone out.
* `Выйти` in the bottom left clears the cookie in that browser only.

There is no lockout after repeated failed logins. On a panel that is also behind nginx basic
auth that is not much of a gap, but it is worth knowing if that layer is ever removed.

<br>

## How the bot is run

The panel does not run the bot as a child process. It hands it to
[**pm2**](https://pm2.keymetrics.io/), which owns the process, using the definitions in
`ecosystem.config.js`. Two consequences are worth knowing:

* Restarting or updating the panel does not stop the bot.
* The same process can be managed from a terminal - `pm2 list`, `pm2 stop rustplus-bot`,
  `pm2 logs rustplus-bot` - and the panel picks up those changes.

The bot never starts by itself. A crash leaves it stopped, with the exit code shown in the
sidebar, so a broken configuration is visible instead of being hidden by a restart loop.

The panel itself can be kept running the same way:

    $ pm2 start ecosystem.config.js --only rustplus-gui
    $ pm2 save

<br>

## Sidebar

At the top are the account currently logged in, its role, and a button to log out.

Below that is the bot's Discord identity, the name of the paired Rust server, the bot's
state and, while it runs, the process id, uptime, memory and CPU. The bot name comes from
its own login line, so before the first successful login the configured name is shown
instead. The server line is left out entirely while nothing is paired.

One button starts the bot and turns into a stop button while it runs. To its right is a
gear button that opens the Rust+ pairing dialog, shown to an admin only. Below both sits a
restart button, which is also the way to apply changed settings.

<br>

## Panel messages

Not to be confused with the `Уведомления` tab, which is a separate and still empty thing.

Anything the panel has to say - a save, a failure, a restart - appears as a toast in the top
right corner. Several stack downwards, newest at the bottom, and the ones below slide up as
the older ones go. The strip along the bottom edge of a toast empties from right to left and
shows how long it has left; toasts disappear on their own after four seconds.

<br>

## Pairing with a Rust server

Admin only, like the settings tab.

Normally a server is paired by pressing **Pair** in the Rust+ app while in game: the bot
receives a push notification and stores the server in `instances/<guildId>.json`. The gear
button next to the start button does the same thing from the browser, which is useful when
nobody can get in game to press the button.

Four values are needed to connect, and they are exactly what the push notification carries:

Field          | Note
-------------- | ----
`IP сервера`   | The server's ip or hostname, not the Battlemetrics page.
`Порт Rust+`   | The Rust+ app port, which is not the game port. Usually `28082`.
`Steam ID`     | 17 digits, the player whose token is used.
`Player token` | Whole number handed out by the server at pairing. May be negative.

The rest is presentation and can be left empty. `Название сервера` is worth filling in
anyway: the bot looks the server up on Battlemetrics by name, and without it the server
message in Discord has no title. Empty `Ссылка на картинку` and `Сайт сервера` fall back to
the defaults in `src/util/constants.js`, and an empty name falls back to `ip:port`.

`Подключаться к этому серверу при запуске бота` sets the server as `activeServer`, which is
the one the bot connects to on startup. Unchecking it keeps the server in the list but
leaves the bot unconnected.

Opening the dialog prefills it from the active server, or from the only server in the list
if none is active. Editing the ip or the port moves the existing entry rather than leaving a
duplicate behind, and paired devices - switches, alarms, storage monitors - are carried over.

If the bot has never run, there is no `instances/` file to write into and the dialog says so.
The bot has to start once and join the Discord server first, because the same file also holds
the ids of the channels it creates.

The bot keeps the whole instance in memory and rewrites the file on every change, so a save
while it runs would be overwritten moments later. The panel stops the bot around the write
and starts it again afterwards; the save button says `Сохранить и перезапустить` when that is
about to happen. While the bot is stopped the file is simply written.

The dialog covers server pairing only. FCM credentials, which the bot needs for alarm and
device pairing notifications, are still managed with the `/credentials` command in Discord.
Without them the bot connects to the server just fine, it only stops receiving those pushes.

<br>

## Tabs

### Logs

Everything the bot writes to stdout and stderr, colours included, as it happens. The panel
keeps the last 2000 lines of the current run in memory and replays them when a page is
opened or reloaded, so a refresh does not lose the output. The buffer is cleared every time
the bot starts, which means the window always shows the run in progress rather than a
mixture of old and new sessions.

`Clear` empties the window in the browser. The log files under `logs/` are never touched by
it.

### Notifications

Reserved, currently empty.

### Settings

Admin only - the tab is not shown to a plain user, and the routes behind it refuse a user
session.

Three fields:

Field       | Stored as               | Note
----------- | ----------------------- | ----
`Имя бота`  | `RPP_DISCORD_USERNAME`  | On startup the bot renames itself in Discord to this name and uses it as its nickname in the guild.
`bot id`    | `RPP_DISCORD_CLIENT_ID` | Masked; the eye button reveals it, the second button copies it.
`bot token` | `RPP_DISCORD_TOKEN`     | Masked the same way.

Values are written to `.env` in the repository root, which is listed in `.gitignore`, so the
token stays out of version control. `config/index.js` already prefers environment variables
over its own defaults, so it is left at its committed state with empty defaults and nothing
else has to be edited.

Handing those variables to the bot is pm2's job: both `ecosystem.config.js` and the panel's
own start read `.env` and pass the values into the process environment. Nothing loads `.env`
by itself, so starting the bot outside pm2 with a bare `npm start` leaves the Discord
credentials empty and the bot cannot log in. Start it from the panel, or with
`pm2 start ecosystem.config.js --only rustplus-bot`.

`Сохранить` becomes available as soon as a field is edited, `Отмена` restores the values as
they were last saved. Input is validated before anything is written: the client id has to be
numeric and the token has to look like a token, otherwise the save is rejected and `.env` is
left alone.

Discord credentials are read once at startup, so a running bot keeps using the old ones. The
panel says so after saving and offers a restart on the spot.
