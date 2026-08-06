# Частые вопросы
- [При `npm install` возникает ошибка](#when-i-run-npm-install-i-get-an-error)
- [Креденшелы добавлены, но при пейринге нет уведомления](#credentials-added-but-no-pair-notification)
- [Бот сбрасывает права каналов после перезапуска](#bot-reset-channel-permissions)
- [При запуске бота ошибка 'ERROR: {"code":"DisallowedIntents"}'](#disallowed-intents)
- [При запуске бота ошибка 'ERROR: {"code": "TokenInvalid"}'](#token-invalid)
- [При запуске бота ошибка 'ERROR: SyntaxError: Unexpected token '', ""... is not valid JSON' или 'ERROR: SyntaxError: Unexpected token in JSON at position 0'](#unexpected-token-invalid-json)
- [Приложение для креденшелов после входа пустое](#credential-app-empty)
- [Панель открывается, а бот не запускается](#bot-does-not-start-from-panel)
- [Забыл пароль от веб-панели](#forgot-panel-password)
- [Не получается войти через Steam](#steam-login-fails)

<a name="when-i-run-npm-install-i-get-an-error"></a>
## При `npm install` возникает ошибка

Если вы видите ошибку с картинки ниже, попробуйте выполнить `npm i -g npm`. После этого
`npm install` обычно проходит.
![npm install error](docs/images/faq/npm-install-error.png)


<a name="credentials-added-but-no-pair-notification"></a>
## Креденшелы добавлены, но при пейринге нет уведомления

Причин может быть несколько. Возможно, креденшелы устарели: они живут около двух недель, так что
попробуйте сгенерировать их заново через
[rustplusplus credential application](https://github.com/alexemanuelol/rustplusplus-credential-application)
или на [сайте](https://rustplusplus-credentials.netlify.app/).

Если уведомлений всё равно нет, а параллельно вы пользуетесь приложением Rust+ и уведомления о
пейринге приходят туда, дело может быть в этом. Одновременно работать оба приложения могут, но так
делать не стоит: с одними и теми же креденшелами Steam в разных местах уведомления становятся
нестабильными, часть всё же доходит. При пейринге сервера или Умного устройства можно просто
повторить попытку несколько раз, в итоге уведомление придёт.

Сервер при этом можно привязать и без уведомлений - вручную из
[веб-панели](docs/web_panel.md#подключение-к-серверу-rust).


<a name="bot-reset-channel-permissions"></a>
## Бот сбрасывает права каналов после перезапуска

Так задумано. Возможно, в будущем это изменится, а пока используйте команду `/role`, чтобы задать
роль, которой будут видны каналы.


<a name="disallowed-intents"></a>
## При запуске бота ошибка 'ERROR: {"code":"DisallowedIntents"}'

![DisallowedIntents](docs/images/faq/disallowedintents.png)

Значит, пропущен шаг 9 в инструкции по настройке. Выгоните бота с Discord-сервера и пройдите
[инструкцию](docs/discord_bot_setup.md) начиная с шага 9.


<a name="token-invalid"></a>
## При запуске бота ошибка 'ERROR: {"code": "TokenInvalid"}'

![TokenInvalid](docs/images/faq/token_invalid.png)

Токен неверный. Проверьте значение `RPP_DISCORD_TOKEN` в файле `.env` в корне репозитория - или
откройте вкладку `Настройки` в [веб-панели](docs/web_panel.md#настройки) и посмотрите поле
`bot token` кнопкой с глазом. Токен показывается в Discord один раз, поэтому при малейшем сомнении
проще сбросить его в
[Discord Developers Applications](https://discord.com/developers/applications) и сохранить заново.

Бывает и так, что репозиторий склонировали дважды - через git и zip-архивом, - токен прописали в
одном, а запускают другой. Убедитесь, что `.env` лежит в том каталоге, из которого вы запускаете
бота.

Ещё один вариант: бота запустили в обход pm2 обычным `npm start`. Тогда `.env` не читается вообще,
и токен оказывается пустым. Запускайте бота из панели или командой
`pm2 start ecosystem.config.js --only rustplus-bot`.


<a name="unexpected-token-invalid-json"></a>
## При запуске бота ошибка 'ERROR: SyntaxError: Unexpected token '', ""... is not valid JSON'

![Unexpected token in json 1](docs/images/faq/unexpected_token_invalid_json.png)
![Unexpected token in json 2](docs/images/faq/unexpected_token_invalid_json_at_pos_0.png)

Такое случается у некоторых после падения компьютера. Решения пока нет, следить за развитием можно
в [issue на GitHub](https://github.com/alexemanuelol/rustplusplus/issues/309). Чтобы продолжить
работу, удалите свой instance-файл из каталога `instances/` - при следующем запуске бот создаст
новый. Учтите, что вместе с ним потеряются привязки серверов и Умных устройств.


<a name="credential-app-empty"></a>
## Приложение для креденшелов после входа пустое

Если после входа со своими данными Steam приложение выглядит как на картинке ниже, дело может быть в
регионе или в чём-то ещё, что мешает сгенерировать креденшелы. Попробуйте вместо приложения
[сайт](https://rustplusplus-credentials.netlify.app/).

![credential app empty](docs/images/faq/empty-credential-app.png)


<a name="bot-does-not-start-from-panel"></a>
## Панель открывается, а бот не запускается

Панель не держит бота сама, она отдаёт его pm2, и после падения бот остаётся остановленным - код
выхода видно в сайдбаре. Смотрите вкладку `Логи`: там весь вывод текущего запуска. Самое частое -
пустые или неверные `bot id` и `bot token` на вкладке `Настройки`. Помните, что бот читает их только
при старте, поэтому после сохранения нужен перезапуск.


<a name="forgot-panel-password"></a>
## Забыл пароль от веб-панели

Логины и пароли панели лежат в открытом виде в `.env` в корне репозитория, в переменных
`GUI_ADMIN_USERNAME`, `GUI_ADMIN_PASSWORD`, `GUI_USER_USERNAME` и `GUI_USER_PASSWORD`. Отредактируйте
файл и перезапустите панель. Подробнее - [Веб-панель](docs/web_panel.md#учётные-записи-и-роли).


<a name="steam-login-fails"></a>
## Не получается войти через Steam

Панель показывает причину на странице входа:

| Сообщение                                    | Что случилось                                                                                                               |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `Этот Steam-аккаунт не в списке разрешённых` | SteamID64 не найден ни в `GUI_ADMIN_STEAMIDS`, ни в `GUI_USER_STEAMIDS`. Админ добавляет его на вкладке `Настройки`.        |
| `Ссылка для входа устарела`                  | С момента нажатия кнопки прошло больше 10 минут. Нажмите ещё раз.                                                           |
| `Steam не подтвердил вход`                   | Ответ Steam не прошёл проверку подписи. Чаще всего это несовпадение `GUI_PUBLIC_URL` с адресом, по которому открыта панель. |
| `Не удалось связаться со Steam`              | С хоста панели нет исходящего доступа к `steamcommunity.com`, либо Steam лежит.                                             |

Отдельный случай: вход прошёл, но вместо ника показывается SteamID64. Значит ни Steam Web API, ни
публичный XML профиля не ответили - на работу панели это не влияет.
Подробнее - [Веб-панель](docs/web_panel.md#вход-через-steam).
