<p align="center">
<img src="./rustplusplus.png" width="500"></a>
</p>

<p align="center">
<a href="https://discord.gg/vcrKbKVAbc"><img src="https://img.shields.io/badge/Discord-Alexemanuel-%237289DA?style=flat&logo=discord" alt="discord"/></a>
<a href="https://www.reddit.com/user/Alexemanuelol"><img src="https://img.shields.io/badge/Reddit-Alexemanuelol-FF4500?style=flat&logo=reddit" alt="reddit"/></a>
<a href="https://ko-fi.com/alexemanuelol"><img src="https://img.shields.io/badge/Donate%20a%20Coffee-alexemanuelol-yellow?style=flat&logo=buy-me-a-coffee" alt="donate on ko-fi"/></a>

<p align="center">
<a href="https://crowdin.com/project/rustplusplus"><img src="https://badges.crowdin.net/rustplusplus/localized.svg" alt="crowdin"/></a>
</p>

<p align="center">
    <a href="https://discord.gg/vcrKbKVAbc">
        <img src="./join_discord.png" width="250">
    </a>
</p>

<h1 align="center"><em><b>rustplusplus</b> ~ Rust+ Discord Bot</em></h1>
</p>

Discord-бот на NodeJS, который через библиотеку [rustplus.js](https://github.com/liamcottle/rustplus.js)
использует возможности [приложения Rust+](https://rust.facepunch.com/companion) и добавляет к ним
кучу удобств.

Это форк [rustplusplus](https://github.com/alexemanuelol/rustplusplus). Отличия от upstream:
[**веб-панель**](docs/web_panel.md) для управления ботом из браузера и документация на русском.


## **Видео по настройке**

[![Image of setup video](https://www.youtube.com/s/desktop/4a88d8c6/img/favicon_144x144.png)](https://youtu.be/GX03brJiMZg)

## **Возможности**

* Уведомления об [игровых событиях](docs/discord_text_channels.md#events-channel) (патрульный вертолёт, грузовой корабль, Chinook 47, активация нефтяных вышек).
* Управление [Умными переключателями](docs/smart_devices.md#smart-switches) и их группами из Discord или из командного чата в игре.
* [Умные сигнализации](docs/smart_devices.md#smart-alarms), которые уведомляют в Discord или в игре при срабатывании.
* [Мониторы хранилищ](docs/smart_devices.md#storage-monitors) для отслеживания upkeep шкафа или содержимого ящика и торгового автомата.
* [Канал information](docs/discord_text_channels.md#information-channel) со сведениями о сервере, текущих событиях и состоянии команды.
* Переписка с сопартийцами [из Discord в игру](docs/discord_text_channels.md#teamchat-channel) и обратно.
* Слежение за другими командами через [трекеры Battlemetrics](docs/discord_text_channels.md#trackers-channel).
* Много [удобных команд](docs/commands.md) для Discord и для игры.
* [Веб-панель](docs/web_panel.md): запуск и остановка бота кнопкой, логи в браузере, настройка токена Discord, привязка сервера Rust без входа в игру, вход по паролю или через Steam.
* [Полный список возможностей](docs/full_list_features.md).


## **Документация**

> Документация лежит [здесь](docs/documentation.md). Она описывает и возможности бота, и
> `как его настроить`, так что заглянуть стоит 😉

## **Креденшелы**

> Креденшелы получаются через `rustplusplus credential application`. Скачать можно
> [здесь](https://github.com/alexemanuelol/rustplusplus-credential-application/releases/download/v1.4.0/rustplusplus-1.4.0-win-x64.exe),
> либо воспользоваться [веб-версией](docs/credentials_web_version.md).


## **Как запустить бота**

> Из корня репозитория запускается веб-панель:

    $ npm run gui

> Дальше откройте [http://localhost:3000](http://localhost:3000), войдите, на вкладке `Настройки`
> сохраните имя бота, `bot id` и `bot token` и нажмите `Запустить`. Подробнее -
> [**Веб-панель**](docs/web_panel.md).

Бот запускается под `pm2` и живёт независимо от панели, поэтому перезапуск панели его не трогает.
То же самое из терминала:

    $ pm2 start ecosystem.config.js --only rustplus-bot

Запускать бота напрямую (`npm start`) не стоит: `.env` сам по себе никто не подгружает, и без
переменных окружения `RPP_DISCORD_CLIENT_ID` и `RPP_DISCORD_TOKEN` бот не сможет войти в Discord.


## **Как обновить репозиторий**

    $ git pull --rebase origin main
    $ npm install

Скрипты `update.bat` и `update.sh` из upstream тянут ветку `master`, которой в этом форке нет,
поэтому пока обновляйтесь командами выше.


## **Запуск через docker**

    $ docker run --rm -it -v ${pwd}/credentials:/app/credentials -v ${pwd}/instances:/app/instances -v ${pwd}/logs:/app/logs -e RPP_DISCORD_CLIENT_ID=111....1111 -e RPP_DISCORD_TOKEN=token --name rpp ghcr.io/alexemanuelol/rustplusplus

или

    $ docker-compose up -d

Подставьте свои значения `RPP_DISCORD_CLIENT_ID` и `RPP_DISCORD_TOKEN` в команду или в
`docker-compose.yml`. Учтите: и команда, и `docker-compose.yml` используют готовый образ upstream,
в котором нет изменений этого форка, в том числе веб-панели. Чтобы запустить в docker именно форк,
соберите образ сами из `Dockerfile` в корне репозитория и укажите его вместо
`ghcr.io/alexemanuelol/rustplusplus`.

## **Благодарности**

**liamcottle**@GitHub - за библиотеку [rustplus.js](https://github.com/liamcottle/rustplus.js).
<br>
**alexemanuelol**@GitHub - за [rustplusplus](https://github.com/alexemanuelol/rustplusplus), от
которого пошёл этот форк.
<br>
**.Vegas.#4844**@Discord - за отличные иконки!
