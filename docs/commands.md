# Команды

> Команды выполняются из Discord или из командного чата в игре. Чтобы пользоваться слэш-командами в
> Discord, нужно иметь роль, назначенную боту. Если роль не задана, слэш-команды по умолчанию
> доступны всем. Чтобы пользоваться игровыми командами, нужно быть в той же игровой команде, что и
> владелец бота. Игровые команды работают только в командном чате, не в общем. Игровые команды можно
> выполнять и из текстового канала Discord `commands`.

- [Слэш-команды Discord](commands.md#discord-slash-commands)
- [Игровые команды](commands.md#in-game-commands)

<a name="discord-slash-commands"></a>
# Слэш-команды Discord

| Слэш-команда                                      | Описание                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| [**/alarm**](commands.md#alarm)                   | Операции для Умных сигнализаций.                                    |
| [**/alias**](commands.md#alias)                   | Создать псевдоним для команды или последовательности символов.      |
| [**/blacklist**](commands.md#blacklist)           | Запретить пользователю пользоваться ботом.                          |
| [**/cctv**](commands.md#cctv)                     | Коды CCTV-камер для монумента.                                      |
| [**/craft**](commands.md#craft)                   | Стоимость крафта предмета.                                          |
| [**/credentials**](commands.md#credentials)       | Установить или очистить креденшелы аккаунта.                        |
| [**/decay**](commands.md#decay)                   | Время разрушения предмета.                                          |
| [**/despawn**](commands.md#despawn)               | Время, через которое предмет исчезает, если его выбросить.          |
| [**/help**](commands.md#help)                     | Справка о боте.                                                     |
| [**/item**](commands.md#item)                     | Информация о предмете.                                              |
| [**/leader**](commands.md#leader)                 | Передать лидерство сопартийцу или забрать его.                      |
| [**/map**](commands.md#map)                       | Карта сервера, к которому бот подключён.                            |
| [**/market**](commands.md#market)                 | Операции для игровых торговых автоматов.                            |
| [**/players**](commands.md#players)               | Информация об игроках по данным Battlemetrics.                      |
| [**/recycle**](commands.md#recycle)               | Что получится при переработке предмета.                             |
| [**/research**](commands.md#research)             | Стоимость исследования предмета.                                    |
| [**/reset**](commands.md#reset)                   | Сброс каналов Discord.                                              |
| [**/role**](commands.md#role)                     | Установить или очистить роль, которой видна категория rustplusplus. |
| [**/stack**](commands.md#stack)                   | Размер стака предмета.                                              |
| [**/storagemonitor**](commands.md#storagemonitor) | Операции для Мониторов хранилищ.                                    |
| [**/switch**](commands.md#switch)                 | Операции для Умных переключателей.                                  |
| [**/upkeep**](commands.md#upkeep)                 | Стоимость upkeep предмета.                                          |
| [**/uptime**](commands.md#uptime)                 | Аптайм бота и сервера.                                              |
| [**/voice**](commands.md#voice)                   | Операции с голосовым каналом.                                       |


## **/alarm**

> **Операции для Умных сигнализаций.**

| Подкоманда | Опции   | Описание                                              | Обязательно |
| ---------- | ------- | ----------------------------------------------------- | ----------- |
| `edit`     | &nbsp;  | Изменить свойства Умной сигнализации.                 | &nbsp;      |
| &nbsp;     | `id`    | ID Умной сигнализации.                                | `True`      |
| &nbsp;     | `image` | Картинка, которая лучше всего описывает сигнализацию. | `True`      |

![Discord Slash Command alarm Image](images/slash_commands/alarms_edit.png)


## **/alias**

> **Создать псевдоним для команды или последовательности символов.**

| Подкоманда | Опции   | Описание                                    | Обязательно |
| ---------- | ------- | ------------------------------------------- | ----------- |
| `add`      | &nbsp;  | Добавить псевдоним.                         | &nbsp;      |
| &nbsp;     | `alias` | Сам псевдоним.                              | `True`      |
| &nbsp;     | `value` | Команда или последовательность символов.    | `True`      |
| `remove`   | &nbsp;  | Удалить псевдоним.                          | &nbsp;      |
| &nbsp;     | `index` | Индекс псевдонима, который нужно удалить.   | `True`      |
| `show`     | &nbsp;  | Показать все зарегистрированные псевдонимы. | &nbsp;      |

![Discord Slash Command alias Image](images/slash_commands/alias.png)


## **/blacklist**

> **Запретить пользователю пользоваться ботом.**

| Подкоманда | Опции          | Описание                                | Обязательно |
| ---------- | -------------- | --------------------------------------- | ----------- |
| `add`      | &nbsp;         | Добавить пользователя в чёрный список.  | &nbsp;      |
| &nbsp;     | `discord_user` | Пользователь Discord.                   | `False`     |
| &nbsp;     | `steamid`      | Steamid пользователя.                   | `False`     |
| `remove`   | &nbsp;         | Убрать пользователя из чёрного списка.  | &nbsp;      |
| &nbsp;     | `discord_user` | Пользователь Discord.                   | `False`     |
| &nbsp;     | `steamid`      | Steamid пользователя.                   | `False`     |
| `show`     | &nbsp;         | Показать пользователей в чёрном списке. | &nbsp;      |

![Discord Slash Command blacklist Image](images/slash_commands/blacklist.png)


## **/cctv**

> **Коды CCTV-камер для монумента.**

| Подкоманда | Опции      | Описание       | Обязательно |
| ---------- | ---------- | -------------- | ----------- |
| &nbsp;     | `monument` | Монумент Rust. | `True`      |

![Discord Slash Command monument Image](images/slash_commands/cctv.png)


## **/craft**

> **Стоимость крафта предмета.**

| Подкоманда | Опции      | Описание              | Обязательно |
| ---------- | ---------- | --------------------- | ----------- |
| &nbsp;     | `name`     | Название предмета.    | `False`     |
| &nbsp;     | `id`       | ID предмета.          | `False`     |
| &nbsp;     | `quantity` | Количество предметов. | `False`     |

![Discord Slash Command craft Image](images/slash_commands/craft.png)


## **/credentials**

> **Добавить или удалить креденшелы аккаунта.**

| Подкоманда   | Опции                | Описание                                    | Обязательно |
| ------------ | -------------------- | ------------------------------------------- | ----------- |
| `add`        | &nbsp;               | Добавить креденшелы.                        | &nbsp;      |
| &nbsp;       | `gcm_android_id`     | GCM Android ID.                             | `True`      |
| &nbsp;       | `gcm_security_token` | GCM Security Token.                         | `True`      |
| &nbsp;       | `steam_id`           | Steam ID.                                   | `True`      |
| &nbsp;       | `issued_date`        | Дата выдачи креденшелов.                    | `True`      |
| &nbsp;       | `expire_date`        | Дата истечения креденшелов.                 | `True`      |
| &nbsp;       | `host`               | Сделать этот аккаунт владельцем бота.       | `False`     |
| `remove`     | &nbsp;               | Удалить креденшелы.                         | &nbsp;      |
| &nbsp;       | `steam_id`           | Steam ID.                                   | `False`     |
| `show`       | &nbsp;               | Показать все зарегистрированные креденшелы. | &nbsp;      |
| `set_hoster` | &nbsp;               | Назначить владельца бота.                   | &nbsp;      |
| &nbsp;       | `steam_id`           | Steam ID.                                   | `False`     |

![Discord Slash Command credentials Image](images/slash_commands/credentials.png)


## **/decay**

> **Время разрушения предмета.**

| Подкоманда | Опции  | Описание             | Обязательно |
| ---------- | ------ | -------------------- | ----------- |
| &nbsp;     | `name` | Название предмета.   | `False`     |
| &nbsp;     | `id`   | ID предмета.         | `False`     |
| &nbsp;     | `hp`   | Текущее HP предмета. | `False`     |

![Discord Slash Command decay Image](images/slash_commands/decay.png)


## **/despawn**

> **Время, через которое выброшенный предмет исчезает.**

| Подкоманда | Опции  | Описание           | Обязательно |
| ---------- | ------ | ------------------ | ----------- |
| &nbsp;     | `name` | Название предмета. | `False`     |
| &nbsp;     | `id`   | ID предмета.       | `False`     |

Указать нужно что-то одно - `name` или `id`. Без обоих команда ответит, что не хватает названия
или идентификатора.


## **/help**

> Справка о боте.

![Discord Slash Command help Image](images/slash_commands/help.png)


## **/item**

> **Информация о предмете.**

| Подкоманда | Опции  | Описание           | Обязательно |
| ---------- | ------ | ------------------ | ----------- |
| &nbsp;     | `name` | Название предмета. | `False`     |
| &nbsp;     | `id`   | ID предмета.       | `False`     |

![Discord Slash Command item Image](images/slash_commands/item.png)


## **/leader**

> **Передать лидерство сопартийцу или забрать его.**

| Подкоманда | Опции    | Описание        | Обязательно |
| ---------- | -------- | --------------- | ----------- |
| &nbsp;     | `member` | Имя сопартийца. | `True`      |

![Discord Slash Command leader Image](images/slash_commands/leader.png)


## **/map**

> **Карта сервера, к которому бот подключён.**

| Подкоманда  | Опции  | Описание                                   | Обязательно |
| ----------- | ------ | ------------------------------------------ | ----------- |
| `all`       | &nbsp; | Карта с названиями монументов и маркерами. | &nbsp;      |
| `clean`     | &nbsp; | Чистая карта.                              | &nbsp;      |
| `monuments` | &nbsp; | Карта с названиями монументов.             | &nbsp;      |
| `markers`   | &nbsp; | Карта с маркерами.                         | &nbsp;      |

![Discord Slash Command map Image](images/slash_commands/map.png)


## **/market**

> **Операции для игровых торговых автоматов.**

| Подкоманда    | Опции   | Описание                                   | Обязательно |
| ------------- | ------- | ------------------------------------------ | ----------- |
| `search`      | &nbsp;  | Найти товар в торговых автоматах.          | &nbsp;      |
| &nbsp;        | `order` | Тип заказа для поиска (all, buy, sell).    | `True`      |
| &nbsp;        | `name`  | Название товара.                           | `False`     |
| &nbsp;        | `id`    | ID товара.                                 | `False`     |
| `subscribe`   | &nbsp;  | Подписаться на товар в торговых автоматах. | &nbsp;      |
| &nbsp;        | `order` | Тип заказа (all, buy, sell).               | `True`      |
| &nbsp;        | `name`  | Название товара.                           | `False`     |
| &nbsp;        | `id`    | ID товара.                                 | `False`     |
| `unsubscribe` | &nbsp;  | Отписаться от товара в торговых автоматах. | &nbsp;      |
| &nbsp;        | `order` | Тип заказа (all, buy, sell).               | `True`      |
| &nbsp;        | `name`  | Название товара.                           | `False`     |
| &nbsp;        | `id`    | ID товара.                                 | `False`     |
| `list`        | &nbsp;  | Показать список подписок.                  | &nbsp;      |

![Discord Slash Command market Image](images/slash_commands/market.png)


## **/players**

> **Информация об игроках по данным Battlemetrics.** Подкоманда `name` без опции `name` покажет всех
> игроков в зависимости от опции `status`. Подкоманда `playerid` даёт более подробную информацию по
> одному игроку.

| Подкоманда | Опции             | Описание                                                       | Обязательно |
| ---------- | ----------------- | -------------------------------------------------------------- | ----------- |
| `name`     | &nbsp;            | Искать игрока на Battlemetrics по нику.                        | &nbsp;      |
| &nbsp;     | `status`          | Искать игроков, которые онлайн/офлайн/любых.                   | `True`      |
| &nbsp;     | `name`            | Ник игрока.                                                    | `False`     |
| &nbsp;     | `battlemetricsid` | Battlemetrics ID сервера (по умолчанию - подключённый сервер). | `False`     |
| `playerid` | &nbsp;            | Искать игрока на Battlemetrics по id.                          | &nbsp;      |
| &nbsp;     | `playerid`        | ID игрока.                                                     | `True`      |
| &nbsp;     | `battlemetricsid` | Battlemetrics ID сервера (по умолчанию - подключённый сервер). | `False`     |

![Discord Slash Command players Image](images/slash_commands/players.png)
![Discord Slash Command players all players Image](images/slash_commands/players_all_players.png)
![Discord Slash Command players specific user Image](images/slash_commands/players_specific_user.png)


## **/recycle**

> **Что получится при переработке предмета.**

| Подкоманда | Опции           | Описание                                                                        | Обязательно |
| ---------- | --------------- | ------------------------------------------------------------------------------- | ----------- |
| &nbsp;     | `name`          | Название предмета.                                                              | `False`     |
| &nbsp;     | `id`            | ID предмета.                                                                    | `False`     |
| &nbsp;     | `quantity`      | Количество предметов.                                                           | `False`     |
| &nbsp;     | `recycler-type` | Тип переработчика (переработчик, измельчитель, переработчик в безопасной зоне). | `False`     |

![Discord Slash Command recycle Image](images/slash_commands/recycle.png)


## **/research**

> **Стоимость исследования предмета.**

| Подкоманда | Опции  | Описание           | Обязательно |
| ---------- | ------ | ------------------ | ----------- |
| &nbsp;     | `name` | Название предмета. | `False`     |
| &nbsp;     | `id`   | ID предмета.       | `False`     |

![Discord Slash Command research Image](images/slash_commands/research.png)


## **/reset**

> **Сброс каналов Discord.**

| Подкоманда        | Опции  | Описание                                 | Обязательно |
| ----------------- | ------ | ---------------------------------------- | ----------- |
| `discord`         | &nbsp; | Сбросить каналы Discord.                 | &nbsp;      |
| `information`     | &nbsp; | Сбросить канал information.              | &nbsp;      |
| `servers`         | &nbsp; | Сбросить канал servers.                  | &nbsp;      |
| `settings`        | &nbsp; | Сбросить канал settings.                 | &nbsp;      |
| `switches`        | &nbsp; | Сбросить каналы switches и switchgroups. | &nbsp;      |
| `alarms`          | &nbsp; | Сбросить канал alarms.                   | &nbsp;      |
| `storagemonitors` | &nbsp; | Сбросить канал storagemonitors.          | &nbsp;      |
| `trackers`        | &nbsp; | Сбросить канал trackers.                 | &nbsp;      |

![Discord Slash Command reset Image](images/slash_commands/reset.png)


## **/role**

> **Установить или очистить роль, которой будет видно содержимое категории rustplusplus.**

| Подкоманда | Опции  | Описание                                       | Обязательно |
| ---------- | ------ | ---------------------------------------------- | ----------- |
| `set`      | &nbsp; | Задать роль.                                   | &nbsp;      |
| &nbsp;     | `role` | Роль, которой будут видны каналы rustplusplus. | `True`      |
| `clear`    | &nbsp; | Очистить роль, чтобы каналы видели все.        | &nbsp;      |

![Discord Slash Command role Image](images/slash_commands/role.png)


## **/stack**

> **Размер стака предмета.**

| Подкоманда | Опции  | Описание           | Обязательно |
| ---------- | ------ | ------------------ | ----------- |
| &nbsp;     | `name` | Название предмета. | `False`     |
| &nbsp;     | `id`   | ID предмета.       | `False`     |

Указать нужно что-то одно - `name` или `id`. Без обоих команда ответит, что не хватает названия
или идентификатора.


## **/storagemonitor**

> **Операции для Мониторов хранилищ.**

| Подкоманда | Опции   | Описание                                         | Обязательно |
| ---------- | ------- | ------------------------------------------------ | ----------- |
| `edit`     | &nbsp;  | Изменить свойства Монитора хранилища.            | &nbsp;      |
| &nbsp;     | `id`    | ID Монитора хранилища.                           | `True`      |
| &nbsp;     | `image` | Картинка, которая лучше всего описывает монитор. | `True`      |

![Discord Slash Command storagemonitor Image](images/slash_commands/storagemonitor.png)


## **/switch**

> **Операции для Умных переключателей.**

| Подкоманда | Опции   | Описание                                            | Обязательно |
| ---------- | ------- | --------------------------------------------------- | ----------- |
| `edit`     | &nbsp;  | Изменить свойства Умного переключателя.             | &nbsp;      |
| &nbsp;     | `id`    | ID Умного переключателя.                            | `True`      |
| &nbsp;     | `image` | Картинка, которая лучше всего описывает устройство. | `True`      |

![Discord Slash Command switch Image](images/slash_commands/switch.png)


## **/upkeep**

> **Стоимость upkeep предмета.**

| Подкоманда | Опции  | Описание           | Обязательно |
| ---------- | ------ | ------------------ | ----------- |
| &nbsp;     | `name` | Название предмета. | `False`     |
| &nbsp;     | `id`   | ID предмета.       | `False`     |

![Discord Slash Command upkeep Image](images/slash_commands/upkeep.png)


## **/uptime**

> **Аптайм бота и сервера.**

| Подкоманда | Опции  | Описание        | Обязательно |
| ---------- | ------ | --------------- | ----------- |
| `bot`      | &nbsp; | Аптайм бота.    | &nbsp;      |
| `server`   | &nbsp; | Аптайм сервера. | &nbsp;      |

![Discord Slash Command uptime Image](images/slash_commands/uptime.png)

## **/voice**

> **Операции с голосовым каналом.**

| Подкоманда | Опции  | Описание                          | Обязательно |
| ---------- | ------ | --------------------------------- | ----------- |
| `join`     | &nbsp; | Бот заходит в голосовой канал.    | &nbsp;      |
| `leave`    | &nbsp; | Бот выходит из голосового канала. | &nbsp;      |

![Discord Slash Command uptime Image](images/slash_commands/voice.png)


<a name="in-game-commands"></a>
# Игровые команды

Ниже команды приведены с префиксом `!` и английскими названиями. Префикс меняется в канале
`settings`, а сами названия команд бот понимает и по-английски, и на языке, выбранном там же: при
русском языке работают и `!pop`, и `!население`, и `!стак`, и `!stack`.

| Игровая команда                                                 | Описание                                                                                                               |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [**afk**](commands.md#afk)                                      | Кто из команды сейчас афк.                                                                                             |
| [**alive**](commands.md#alive)                                  | Кто прожил дольше всех.                                                                                                |
| [**cargo**](commands.md#cargo)                                  | Информация о грузовом корабле (где он, сколько до стадии отхода, сколько прошло с последнего раза).                    |
| [**chinook**](commands.md#chinook)                              | Информация о Chinook 47 (где он, сколько прошло с последнего появления).                                               |
| [**connection/connections**](commands.md#connectionconnections) | Последние подключения к серверу.                                                                                       |
| [**craft**](commands.md#craft-ingame)                           | Стоимость крафта предмета.                                                                                             |
| [**death/deaths**](commands.md#deathdeaths)                     | Последние смерти.                                                                                                      |
| [**decay**](commands.md#decay-ingame)                           | Время разрушения предмета.                                                                                             |
| [**despawn**](commands.md#despawn-ingame)                       | Время, через которое выброшенный предмет исчезает.                                                                     |
| [**events**](commands.md#events)                                | Последние события.                                                                                                     |
| [**heli**](commands.md#heli)                                    | Информация о патрульном вертолёте (где он, сколько прошло с момента, когда его сбили, сколько с последнего появления). |
| [**large**](commands.md#large)                                  | Информация о большой нефтяной вышке (сколько до открытия ящика, сколько прошло с последней активации).                 |
| [**leader**](commands.md#leader-1)                              | Передать лидерство или забрать его.                                                                                    |
| [**marker**](commands.md#marker)                                | Свои маркеры в любом месте карты.                                                                                      |
| [**market**](commands.md#market-ingame)                         | Поиск товаров в торговых автоматах и подписки на них.                                                                  |
| [**mute**](commands.md#mute)                                    | Заглушить бота в командном чате.                                                                                       |
| [**note/notes**](commands.md#notenotes)                         | Заметки о важном.                                                                                                      |
| [**offline**](commands.md#offline)                              | Кто из команды офлайн.                                                                                                 |
| [**online**](commands.md#online)                                | Кто из команды онлайн.                                                                                                 |
| [**player/players**](commands.md#playerplayers)                 | Ники и время в игре тех, кто сейчас на сервере (по данным Battlemetrics).                                              |
| [**pop**](commands.md#pop)                                      | Население сервера, размер очереди и максимум.                                                                          |
| [**prox**](commands.md#prox)                                    | Расстояние до трёх ближайших сопартийцев.                                                                              |
| [**recycle**](commands.md#recycle-ingame)                       | Что получится при переработке предмета.                                                                                |
| [**research**](commands.md#research-ingame)                     | Стоимость исследования предмета.                                                                                       |
| [**send**](commands.md#send)                                    | Отправить сообщение пользователю Discord.                                                                              |
| [**small**](commands.md#small)                                  | Информация о малой нефтяной вышке (сколько до открытия ящика, сколько прошло с последней активации).                   |
| [**stack**](commands.md#stack-ingame)                           | Размер стака предмета.                                                                                                 |
| [**steamid**](commands.md#steamid)                              | Steamid сопартийца.                                                                                                    |
| [**team**](commands.md#team)                                    | Ники всех участников команды.                                                                                          |
| [**time**](commands.md#time)                                    | Игровое время и время до дня/ночи.                                                                                     |
| [**timer**](commands.md#timer)                                  | Свои таймеры с уведомлением по истечении.                                                                              |
| [**tr**](commands.md#tr)                                        | Перевести текст на другой язык.                                                                                        |
| [**trf**](commands.md#trf)                                      | Перевести текст с одного языка на другой.                                                                              |
| [**tts**](commands.md#tts)                                      | Отправить текст в речь в канал teamchat в Discord.                                                                     |
| [**unmute**](commands.md#unmute)                                | Вернуть боту голос в командном чате.                                                                                   |
| [**upkeep**](commands.md#upkeep-1)                              | Upkeep всех подключённых мониторов на шкафах.                                                                          |
| [**uptime**](commands.md#uptime-ingame)                         | Аптайм бота и сервера.                                                                                                 |
| [**vendor**](commands.md#vendor)                                | Информация о бродячем торговце (где он, сколько прошло с последнего раза).                                             |
| [**wipe**](commands.md#wipe)                                    | Сколько прошло с вайпа.                                                                                                |



## **afk**

> **Кто из команды сейчас афк.** Афк для этой команды - это отсутствие активности (координаты XY не
> менялись) больше 5 минут.
<br>Команда: `!afk`

![In-Game Command afk Image](images/ingame_commands/afk_ingame.png)


## **alive**

> **Кто прожил дольше всех, либо сколько живёт конкретный сопартиец.**
<br>Команда: `!alive`
<br>Команда: `!alive Alle`

![In-Game Command alive Image](images/ingame_commands/alive_ingame.png)


## **cargo**

> **Информация о грузовом корабле (где он, сколько до стадии отхода, сколько прошло с последнего
> появления на карте).**
<br>Команда: `!cargo`

![In-Game Command cargo Image](images/ingame_commands/cargo_ingame.png)


## **chinook**

> **Информация о Chinook 47 (где он, сколько прошло с последнего появления на карте).**
<br>Команда: `!chinook`

![In-Game Command chinook Image](images/ingame_commands/chinook_ingame.png)


## **connection/connections**

> **Последние подключения команды или конкретного сопартийца.**
<br>Команда: `!connections`
<br>Команда: `!connection Alle`

![In-Game Command connection Image](images/ingame_commands/connection_ingame.png)


## **craft ingame**

> **Стоимость крафта предмета (количество необязательно).**
<br>Команда: `!craft <название-предмета> <количество>`
<br>Команда: `!craft Assault Rifle 10`
<br>Команда: `!craft rocket 100`

![In-Game Command craft Image](images/ingame_commands/craft_ingame.png)


## **death/deaths**

> **Последние смерти команды или конкретного сопартийца.**
<br>Команда: `!deaths`
<br>Команда: `!death Alle`

![In-Game Command death Image](images/ingame_commands/death_ingame.png)


## **decay ingame**

> **Время разрушения предмета.**
<br>Команда: `!decay`
<br>Команда: `!decay Sheet Metal Door`
<br>Команда: `!decay Tug Boat 100`
<br>Команда: `!decay armored wall 450`

![In-Game Command decay Image](images/ingame_commands/decay_ingame.png)


## **despawn ingame**

> **Время, через которое выброшенный предмет исчезает.**
<br>Команда: `!despawn <название-предмета>`
<br>Команда: `!despawn Assault Rifle`
<br>Команда: `!despawn scrap`


## **events**

> **Последние игровые события.** Доступные события: cargo, heli, small, large, chinook
<br>Команда: `!events` - последние 5 событий
<br>Команда: `!events 3` - последние 3 события
<br>Команда: `!events cargo` - последние 5 событий по грузовому кораблю
<br>Команда: `!events cargo 2` - последние 2 события по грузовому кораблю

![In-Game Command events Image](images/ingame_commands/events_ingame.png)


## **heli**

> **Информация о патрульном вертолёте (где он, сколько прошло с момента, когда его сбили, сколько с
> последнего появления на карте).**
<br>Команда: `!heli`

![In-Game Command heli Image](images/ingame_commands/heli_ingame.png)


## **large**

> **Информация о большой нефтяной вышке (сколько до открытия ящика, сколько прошло с последней
> активации).**
<br>Команда: `!large`

![In-Game Command large Image](images/ingame_commands/large_ingame.png)


## **leader**

> **Передать лидерство или забрать его.** Вызов команды без аргументов передаёт лидерство тому, кто
> её написал. Лидерство можно отдать сопартийцу, указав после команды его ник или часть ника.
<br>`Команда работает только если текущий лидер - тот, кто настраивал бота.`

| Подкоманда           | Описание                                         | Обязательно |
| -------------------- | ------------------------------------------------ | ----------- |
| `<team_member_name>` | Ник или часть ника сопартийца (`!leader <ник>`). | `False`     |

![In-Game Command leader Image](images/ingame_commands/leader_ingame.png)


## **marker**

> **Свои маркеры в любом месте карты.** Удобно для тайников: положили стеш, поставили на этом месте
> маркер и позже вернулись точно к нему. Список всех маркеров - `!markers`.

| Подкоманда      | Описание                                                                | Обязательно |
| --------------- | ----------------------------------------------------------------------- | ----------- |
| `add`           | Добавить маркер (`!marker add <название>`).                             | `False`     |
| `remove`        | Удалить маркер (`!marker remove <id>`).                                 | `False`     |
| `<marker_name>` | Вызов с названием маркера даёт навигацию к нему (`!marker <название>`). | `False`     |

![In-Game Command marker Image](images/ingame_commands/marker_ingame.png)


## **market ingame**

> **Поиск товаров в торговых автоматах и подписки на них.**
<br>Команда: `!market search sell Thompson`
<br>Команда: `!market sub sell m249`
<br>Команда: `!market sub all Scrap`
<br>Команда: `!market unsub sell m249`
<br>Команда: `!market list`

| Подкоманда | Описание                                                           | Обязательно |
| ---------- | ------------------------------------------------------------------ | ----------- |
| `search`   | Найти товар в торговых автоматах (`!market search sell thompson`). | `False`     |
| `sub`      | Подписаться на товар (`!market sub all thompson`).                 | `False`     |
| `unsub`    | Отписаться от товара (`!market unsub sell thompson`).              | `False`     |
| `list`     | Показать список подписок (`!market list`).                         | `False`     |

![In-Game Command market Image](images/ingame_commands/market_ingame.png)


## **mute**

> **Заглушить бота в командном чате.** Замолчит всё, что бот обычно пишет в командный чат: ответы на
> команды, уведомления о событиях, таймеры, уведомления Умных устройств.
<br>Команда: `!mute`

![In-Game Command mute Image](images/ingame_commands/mute_ingame.png)


## **note/notes**

> **Заметки о важном.** Список всех заметок - `!notes`, там же показываются их id.

| Подкоманда | Описание                                | Обязательно |
| ---------- | --------------------------------------- | ----------- |
| `add`      | Добавить заметку (`!note add <текст>`). | `False`     |
| `remove`   | Удалить заметку (`!note remove <id>`).  | `False`     |

![In-Game Command notes Image](images/ingame_commands/notes_ingame.png)


## **offline**

> **Кто из команды сейчас офлайн.**
<br>Команда: `!offline`

![In-Game Command offline Image](images/ingame_commands/offline_ingame.png)


## **online**

> **Кто из команды сейчас онлайн.**
<br>Команда: `!online`

![In-Game Command online Image](images/ingame_commands/online_ingame.png)


## **player/players**

> **Ники и время в игре тех, кто сейчас на сервере (по данным Battlemetrics).** Всех, кто сейчас
> онлайн, покажет `!players`. Информацию по конкретному игроку - `!player <ник или часть ника>`.

![In-Game Command players Image](images/ingame_commands/players_ingame.png)
![In-Game Command player Image](images/ingame_commands/player_ingame.png)


## **pop**

> **Население сервера, размер очереди и максимум.**
<br>Команда: `!pop`

![In-Game Command pop Image](images/ingame_commands/pop_ingame.png)


## **prox**

> **Расстояние до трёх ближайших сопартийцев.** Трёх ближайших покажет `!prox`. Расстояние до
> конкретного сопартийца - `!prox <ник или часть ника>`.

![In-Game Command prox Image](images/ingame_commands/prox_ingame.png)


## **recycle ingame**

> **Что получится при переработке предмета (количество необязательно).**
<br>Команда: `!recycle <название-предмета> <количество>`
<br>Команда: `!recycle Assault Rifle 10`
<br>Команда: `!recycle rocket 100`

![In-Game Command recycle Image](images/ingame_commands/recycle_ingame.png)


## **research ingame**

> **Стоимость исследования предмета.**
<br>Команда: `!research <название-предмета>`
<br>Команда: `!research Assault Rifle`
<br>Команда: `!research rocket`

![In-Game Command research Image](images/ingame_commands/research_ingame.png)


## **send**

> **Отправить сообщение пользователю Discord.**
<br>Команда: `!send Alle Hello my friend!`

![In-Game Command send Image](images/ingame_commands/send_ingame.png)


## **small**

> **Информация о малой нефтяной вышке (сколько до открытия ящика, сколько прошло с последней
> активации).**
<br>Команда: `!small`

![In-Game Command small Image](images/ingame_commands/small_ingame.png)


## **stack ingame**

> **Размер стака предмета.**
<br>Команда: `!stack <название-предмета>`
<br>Команда: `!stack Assault Rifle`
<br>Команда: `!stack scrap`


## **steamid**

> **Steamid сопартийца.**

| Подкоманда           | Описание                                          | Обязательно |
| -------------------- | ------------------------------------------------- | ----------- |
| `<team_member_name>` | Ник или часть ника сопартийца (`!steamid <ник>`). | `False`     |

![In-Game Command steamid Image](images/ingame_commands/steamid_ingame.png)


## **team**

> **Ники всех участников команды.**
<br>Команда: `!team`

![In-Game Command team Image](images/ingame_commands/team_ingame.png)


## **time**

> **Игровое время и время до дня/ночи.**
<br>Команда: `!time`

![In-Game Command time Image](images/ingame_commands/time_ingame.png)


## **timer**

> **Свои таймеры, которые уведомят по истечении.** Список всех таймеров - `!timers`.
<br>`Аргумент <time> задаётся в формате 2h15m или 15m10s и так далее, без пробелов между d/h/m/s.`

| Подкоманда | Описание                                       | Обязательно |
| ---------- | ---------------------------------------------- | ----------- |
| `add`      | Добавить таймер (`!timer add <time> <текст>`). | `False`     |
| `remove`   | Удалить таймер (`!timer remove <id>`).         | `False`     |

![In-Game Command timer Image](images/ingame_commands/timer_ingame.png)


## **tr**

> **Перевести текст с английского на другой язык.**
<br>Команда: `!tr <код-языка> <текст>`

| Подкоманда    | Описание                                             | Обязательно |
| ------------- | ---------------------------------------------------- | ----------- |
| `language`    | Узнать код языка (`!tr language <язык>`).            | `False`     |
| `<код-языка>` | Перевести текст на этот язык (`!tr <язык> <текст>`). | `False`     |

![In-Game Command get language code Image](images/ingame_commands/language_code_ingame.png)
![In-Game Command translateTo Image](images/ingame_commands/translateTo_ingame.png)


## **trf**

> **Перевести текст с одного языка на другой.**
<br>Команда: `!trf <код-языка-откуда> <код-языка-куда> <текст>`

![In-Game Command translateFrom Image](images/ingame_commands/translateFrom_ingame.png)

## **tts**

> **Отправить текст в речь в канал teamchat в Discord.**
<br>Команда: `!tts <текст>`

![In-Game Command tts Image](images/ingame_commands/tts_ingame.png)


## **unmute**

> **Вернуть боту голос в командном чате.**
<br>Команда: `!unmute`

![In-Game Command unmute Image](images/ingame_commands/unmute_ingame.png)


## **upkeep**

> **Upkeep всех подключённых мониторов на шкафах.**
<br>Команда: `!upkeep`

![In-Game Command upkeep Image](images/ingame_commands/upkeep_ingame.png)


## **uptime ingame**

> **Аптайм бота и сервера.**
<br>Команда: `!uptime`

![In-Game Command uptime Image](images/ingame_commands/uptime_ingame.png)


## **vendor**

> **Информация о бродячем торговце (где он сейчас, сколько прошло с последнего появления).**
<br>Команда: `!vendor`

![In-Game Command vendor Image](images/ingame_commands/vendor_ingame.png)


## **wipe**

> **Сколько прошло с вайпа.**
<br>Команда: `!wipe`
