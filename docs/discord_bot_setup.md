# Настройка Discord-бота

## Создание Discord-бота

1. Откройте [`Discord Developers Applications`](https://discord.com/developers/applications).
2. Нажмите кнопку `New Application`.

![Setup Discord Bot new application Image](images/bot_setup/new_application_bot_setup.png)

3. Введите имя бота и нажмите `Create`.

![Setup Discord Bot create an application Image](images/bot_setup/create_an_application_bot_setup.png)

4. Скопируйте `APPLICATION ID` - его нужно сохранить как `bot id`, см. [**Куда вписывать bot id и bot token**](#куда-вписывать-bot-id-и-bot-token) ниже.

![Setup Discord Bot copy application id Image](images/bot_setup/copy_application_id_bot_setup.png)

5. Нажмите `Bot`, затем `Add Bot`.

![Setup Discord Bot bot Image](images/bot_setup/bot_bot_setup.png)

6. Нажмите `Yes, do it!`.

![Setup Discord Bot yes create bot Image](images/bot_setup/yes_create_bot_bot_setup.png)

7. Нажмите `Reset Token`, затем `Yes, do it!`.

![Setup Discord Bot reset token Image](images/bot_setup/reset_token_bot_setup.png)

8. Скопируйте `TOKEN` - его нужно сохранить как `bot token`, см. [**Куда вписывать bot id и bot token**](#куда-вписывать-bot-id-и-bot-token) ниже. Токен показывается один раз, при потере его придётся сбросить заново.

![Setup Discord Bot bot token Image](images/bot_setup/bot_token_bot_setup.png)

9. Прокрутите до `Privileged Gateway Intents` и включите их все.

![Setup Discord Bot Privileged Gateway Intents Image](images/bot_setup/privileged_gateway_intents_bot_setup.png)

10. Нажмите `OAuth2`, затем `URL Generator`.

![Setup Discord Bot oauth2 Image](images/bot_setup/oauth2_bot_setup.png)

11. В разделе `SCOPES` выберите `bot` и `applications.commands`.

![Setup Discord Bot scopes Image](images/bot_setup/scopes_bot_setup.png)

12. В разделе `BOT PERMISSIONS` выберите `Administrator`.

![Setup Discord Bot bot permissions Image](images/bot_setup/bot_permissions_bot_setup.png)

13. Скопируйте `GENERATED URL` и откройте его в браузере.

![Setup Discord Bot generated url Image](images/bot_setup/generated_url_bot_setup.png)

14. Добавьте бота на нужный Discord-сервер и нажмите `Continue`.

![Setup Discord Bot add bot to server Image](images/bot_setup/add_bot_to_server_bot_setup.png)

15. Нажмите `Authorise`.

![Setup Discord Bot authorise Image](images/bot_setup/authorise_bot_setup.png)

16. Бот должен появиться в списке участников вашего Discord-сервера.

![Setup Discord Bot bot in server Image](images/bot_setup/bot_in_server_bot_setup.png)

17. Запустите бота из [**веб-панели**](web_panel.md): `npm run gui`, вкладка `Настройки` -> сохранить
    имя, `bot id` и `bot token` -> кнопка `Запустить`. При первом запуске бот создаст все
    отсутствующие текстовые каналы в Discord.

<br>

## Куда вписывать bot id и bot token

Значения хранятся в файле `.env` в корне репозитория, в переменных `RPP_DISCORD_CLIENT_ID` и
`RPP_DISCORD_TOKEN`. `config/index.js` править не нужно: он и так берёт значения из переменных
окружения, а его собственные значения по умолчанию пустые. `.env` перечислен в `.gitignore`,
поэтому токен не попадёт в git.

Есть два способа записать значения.

**Через веб-панель (обычный способ).** Запустите панель, откройте вкладку `Настройки` под
администратором, заполните `Имя бота`, `bot id` и `bot token` и нажмите `Сохранить`. Панель сама
запишет их в `.env`. Подробнее - [**Веб-панель**](web_panel.md#настройки).

**Вручную.** Создайте или откройте `.env` в корне репозитория и добавьте строки:

    RPP_DISCORD_USERNAME=имя бота
    RPP_DISCORD_CLIENT_ID=111....1111
    RPP_DISCORD_TOKEN=токен

Переменные попадают в процесс бота через `pm2` и `ecosystem.config.js`. Сам `.env` никто не
подгружает автоматически, поэтому запуск бота командой `npm start` в обход pm2 оставит логин и
токен пустыми, и бот не сможет войти в Discord. Запускайте его из панели или командой
`pm2 start ecosystem.config.js --only rustplus-bot`.

<br>
Теперь бот с нужными правами добавлен на ваш Discord-сервер, `bot id` и `bot token` сохранены,
и бот запущен первый раз.
