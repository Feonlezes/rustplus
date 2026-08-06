# Креденшелы (веб-версия)

> Чтобы бот работал полноценно, нужно настроить креденшелы. С ними становится возможным пейринг
> серверов и подключение к ним. В отличие от прежней версии в виде `.exe`, веб-версия требует
> браузер Chrome или Firefox.

## **❗️Перед началом**

> Убедитесь, что вы пользуетесь **`Chrome или Firefox`**.
> Веб-версия работает через расширение для браузера: это легче и удобнее, чем довольно тяжёлое
> приложение `.exe`.

## Как получить креденшелы

1. **Откройте [страницу rustplusplus-credentials](https://rustplusplus-credentials.netlify.app/).**

2. **Нажмите кнопку `Install Extension` в правом верхнем углу, установите расширение и обновите
   страницу. После установки должна появиться кнопка `Log In`.**

> [Расширение для Chrome](https://chromewebstore.google.com/detail/rustplusplus-credential-a/ooahmkklkanfgfmphpknpcgdpdcoikhe)

> [Расширение для Firefox](https://addons.mozilla.org/en-US/firefox/addon/rustplusplus-credential-app)

   ![rustplusplus Click Install Extension Image](images/bot_setup/click_install_extension.png)

   ![rustplusplus After Click Install Extension Image](images/bot_setup/after_click_install_extension.png)

3. **Нажмите `Log In` и войдите через Steam.**

   ![Steam Account login Image](images/bot_setup/steam_login_web.png)

4. **После входа откроется страница с готовой слэш-командой `/credentials add ....`.**

   ![rustplusplus Display Page](images/bot_setup/rustplusplus_display_page.png)

5. **Нажмите `Copy`, чтобы скопировать команду.**

   ![Credentials copy Image](images/bot_setup/click_copy_to_clipboard.png)

6. **Вставьте слэш-команду в любой текстовый канал вашего Discord-сервера. Канал не важен, главное,
   чтобы у бота был к нему доступ.**

   ![FCM Credentials discord Image](images/bot_setup/credentials_discord.png)

7. **Процедура одинаковая и для владельца бота, и для любого сопартийца, который хочет
   зарегистрировать свои креденшелы (в основном чтобы работала команда leader). После регистрации
   сопартийцу нужно зайти в игру и сделать пейринг с сервером. Кто из сопартийцев привязан к
   серверу, видно в канале `information` - рядом с именем стоит иконка `P`:**

   ![Teammates Paired with Server](images/bot_setup/teammates_paired.png)

## Зачем нужны креденшелы

Без них не работает:

* Уведомления о пейринге сервера
* Уведомления о пейринге Умных устройств
* Уведомления от Умных сигнализаций
* Уведомления о смерти игрока, пока он офлайн
* Уведомления о входе сопартийцев
* Новости Facepunch

Без креденшелов пейринг из игры до бота не доходит, но сервер можно добавить вручную из
[**веб-панели**](web_panel.md#подключение-к-серверу-rust) - тогда бот подключится к нему и без них.
Команды, каналы Discord и остальные функции при этом работают, не приходят только перечисленные
выше уведомления.

> **Примечание**: веб-версии нужен Chrome или Firefox, желательно свежей версии.

> Rust Companion API выдаёт обновлённый Steam Auth Token, который живёт две недели. Сколько
> осталось, можно посмотреть на [странице rustplusplus-credentials](https://rustplusplus-credentials.netlify.app/display).
