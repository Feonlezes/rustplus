# Текстовые каналы Discord

## Каналы

* [**Information**](discord_text_channels.md#information-channel)
* [**Servers**](discord_text_channels.md#servers-channel)
* [**Settings**](discord_text_channels.md#settings-channel)
* [**Commands**](discord_text_channels.md#commands-channel)
* [**Events**](discord_text_channels.md#events-channel)
* [**Teamchat**](discord_text_channels.md#teamchat-channel)
* [**Switches**](discord_text_channels.md#switches-channel)
* [**Switchgroups**](discord_text_channels.md#switch-groups-channel)
* [**Alarms**](discord_text_channels.md#alarms-channel)
* [**Storagemonitors**](discord_text_channels.md#storagemonitors-channel)
* [**Activity**](discord_text_channels.md#activity-channel)
* [**Trackers**](discord_text_channels.md#trackers-channel)


<a name="information-channel"></a>
## Канал information

> Канал `information` показывает информацию о сервере Rust, к которому бот подключён. Он разделён на
> четыре части: `карта`, `информация о сервере`, `информация о событиях` и `информация о сопартийцах`
> (см. ниже).

**Карта** - просто изображение карты сервера Rust.
<br>

**Информация о сервере** - собственно данные о сервере:
- Сколько игроков сейчас онлайн
- Игровое время
- Сколько времени прошло с вайпа карты
- Время до дня/ночи
- Размер карты
- Сид карты
- Соль карты
- Название карты
- Строка подключения для консоли в игре
<br>

**Информация о событиях** показывает игровые события:
- Грузовой корабль
- Патрульный вертолёт
- Малая нефтяная вышка
- Большая нефтяная вышка
- Chinook 47
<br>

**Информация о сопартийцах** показывает всю команду: кто онлайн/офлайн/афк/жив/мёртв, где находится,
кто лидер и кто привязан к серверу.

![Discord Text Channel Information](images/channels/information_channel.png)

**Battlemetrics Online Players** показывает всех игроков, которые сейчас онлайн на сервере.


<a name="servers-channel"></a>
## Канал servers

> Канал `servers` содержит список всех привязанных серверов Rust. Если креденшелы настроены, то
> после пейринга сервера в игре (`ESC -> Rust+ -> Pair With Server`) он появляется в канале `servers`
> автоматически. Оттуда вы выбираете, к какому серверу бот должен подключиться, кнопкой `CONNECT`.
> Сервер можно добавить и вручную из [**веб-панели**](web_panel.md#подключение-к-серверу-rust).

Сообщение сервера показывает довольно много: заголовок - название сервера, дальше Battlemetrics Id и
включён ли streamer mode. Описание сообщения - это описание сервера Rust. Там же есть строка
подключения, как в канале `information`, и видно, кто хостит бота для этого сервера.
<br>

У каждого сервера есть несколько кнопок. `CONNECT` подключает бота к серверу, `DISCONNECT` -
отключает. `WEBSITE` открывает сайт сервера, `BATTLEMETRICS` - страницу сервера на Battlemetrics.
Кнопка `EDIT` позволяет изменить `Battlemetrics Id` сервера. Кнопка `CUSTOM TIMERS` позволяет
изменить таймеры: время до входа грузового корабля в стадию отхода и время до открытия запертого
ящика на нефтяной вышке. Кнопка `CREATE TRACKER` создаёт трекер Battlemetrics, который появится в
канале `trackers`. Кнопка `CREATE GROUP` создаёт группу Умных переключателей, которой можно управлять
сразу несколькими переключателями; группа появится в канале `switchgroups`. Чтобы удалить сервер,
нажмите кнопку с корзиной.

![Discord Text Channel Servers](images/channels/servers_channel.png)


<a name="settings-channel"></a>
## Канал settings

> Канал `settings` содержит настройки rustplusplus: язык, пол голоса, префикс команд, отображение
> торговой марки, разрешение команд в игре, режим молчания в игре, уведомления о сопартийцах в игре,
> задержка команд, уведомления Умных сигнализаций, включение команды leader, уведомления
> Battlemetrics, определение вайпа, подписки на товары в торговых автоматах и уведомления о событиях.

![Discord Text Channel Settings](images/channels/settings_channel.png)


<a name="commands-channel"></a>
## Канал commands

> Из канала `commands` можно выполнять игровые команды прямо из Discord.

![Discord Text Channel Commands](images/channels/commands_channel.png)


<a name="events-channel"></a>
## Канал events

> В канал `events` приходят уведомления о событиях:

- `Появился грузовой корабль`
- `Грузовой корабль ушёл`
- `Грузовой корабль вошёл в стадию отхода`
- `Появился патрульный вертолёт`
- `Патрульный вертолёт ушёл`
- `Патрульный вертолёт уничтожен`
- `Запертый ящик на нефтяной вышке открылся`
- `Нефтяная вышка активирована`
- `Появился Chinook 47`
- `Обнаружен новый торговый автомат`

![Discord Text Channel Events](images/channels/events_channel.png)


<a name="teamchat-channel"></a>
## Канал teamchat

> Канал `teamchat` позволяет переписываться с сопартийцами в игре. То, что вы пишете в `teamchat`,
> появляется в игре, а то, что написано в игре, появляется в `teamchat`.

![Discord Text Channel Teamchat](images/channels/teamchat_channel.png)


<a name="switches-channel"></a>
## Канал switches

> В канале `switches` перечислены все привязанные Умные переключатели. См.
> [Умные устройства](smart_devices.md#smart-switches).


<a name="switch-groups-channel"></a>
## Канал switchgroups

> В канале `switchgroups` перечислены все группы Умных переключателей. См.
> [Умные устройства](smart_devices.md#smart-switch-groups).


<a name="alarms-channel"></a>
## Канал alarms

> В канале `alarms` перечислены все привязанные Умные сигнализации. См.
> [Умные устройства](smart_devices.md#smart-alarms).


<a name="storagemonitors-channel"></a>
## Канал storagemonitors

> В канале `storagemonitors` перечислены все привязанные Мониторы хранилищ. См.
> [Умные устройства](smart_devices.md#storage-monitors).


<a name="activity-channel"></a>
## Канал activity

> В канал `activity` попадает много разного: сопартиец зашёл на сервер, вышел, присоединился к
> команде, покинул её, погиб, погиб офлайн; Умное устройство стало недоступно; сработала Умная
> сигнализация; начал разрушаться шкаф; сообщения трекеров; сервер упал или поднялся; новости
> Facepunch; уведомления Battlemetrics и так далее.

![Discord Text Channel Activity](images/channels/activity_channel.png)


<a name="trackers-channel"></a>
## Канал trackers

> Канал `trackers` нужен, чтобы следить за игроками или группами на конкретном сервере
> (онлайн/офлайн/время в игре/время офлайн). Чтобы создать трекер, нажмите кнопку `CREATE TRACKER`
> под нужным сервером в канале `servers`. Новый трекер появится в канале `trackers`.

Сообщение трекера показывает несколько вещей. Заголовок - название трекера, дальше Battlemetrics Id
трекера, Server ID, состояние сервера, включён ли streamer mode и настройка Clan Tag, если она есть.
Ниже перечислены все игроки трекера: `Names`, `Steam ID / Battlemetrics ID` и `Status`.
<br>

Кнопка `ADD PLAYER` добавляет игрока в трекер по steamId или по battlemetrics player id, кнопка
`REMOVE PLAYER` убирает его так же. Для точности и чтобы трекер замечал смену ника, лучше
использовать steamID. Кнопка `EDIT` позволяет изменить `Name` трекера, его `Battlemetrics Id` и
`Clan Tag` для всех игроков трекера. Чтобы удалить трекер, нажмите кнопку с корзиной. Кнопка
`IN-GAME` включает уведомления трекера в командный чат игры. Кнопка `@everyone` определяет,
использовать ли тег `@everyone`, когда кто-то заходит на сервер или выходит с него.

![CREATE TRACKER](images/channels/tracker_create.png)
![Discord Text Channel Trackers](images/channels/trackers_channel.png)
