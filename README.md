# ❄️ Snowball Tracker for Discord

🇬🇧 [English](#english) · 🇷🇺 [Русский](#русский)

---

## English

A live overlay panel for the Discord **Snowball Bot**. It reads the bot's replies in your chat and shows:

- Snowballs, coins, accuracy and hit chance
- `/throw` and `/collect` cooldowns with progress bars
- Cards for `/stats`, the upgrade shop and upgrade purchases
- Discord-style command cards: "Sending…" → "thinking" → result, updated in place with an animation and the response time
- Leaderboards (most hits / coins / pelted) with your rank, rank changes and distance to the top
- Hit streaks, session accuracy, coins per minute and a chart of your last 20 throws
- Shop advisor: what you can afford now, the next goal and roughly how long until you can buy it
- Alerts when cooldowns are ready: tab blinking, optional sound and optional system notifications
- A ⚙️ settings panel; your settings and progress (streak record, ranks, shop data) are remembered between sessions

The script only **reads** the page. It never sends messages and never clicks anything for you.

### Install

**Option A: Tampermonkey (recommended, runs automatically)**
1. Install [Tampermonkey](https://www.tampermonkey.net/) for your browser.
2. Open the script: [snowball-tracker.user.js](https://raw.githubusercontent.com/Menofol/snowball-tracker/main/snowball-tracker.user.js)
3. Tampermonkey shows an install page. Click **Install**.
4. Open Discord in the browser (`discord.com`) and reload the page.

Tampermonkey will also check for updates automatically.

**Option B: Browser console (temporary, lasts until you reload the page)**
1. Open Discord in the browser and press `F12` → **Console**.
2. Copy the contents of `snowball-tracker.user.js` (without the `// ==UserScript==` header) and paste it. Press Enter.
   If the browser warns about pasting, type `allow pasting` first.

### Configure (required, one time)

Click the **⚙️** button in the panel header, enter your names, and press **Save**. On the first run the panel opens by itself.

`Your names / IDs` is a comma-separated list of strings that appear in the bot's replies to **you**: username, display name, user ID. Matching is case-insensitive. Without it the panel will not pick up your messages.

Settings are saved in your browser, so script updates from GitHub do **not** overwrite them. Nothing is sent anywhere.

### Usage

Just play. Run `/stats` once so the panel picks up your numbers, and open the upgrade shop once so the advisor knows the prices.

Messages that were already in the channel when the script started are treated as history and are not counted. Only new messages count.

- Drag the header to move the panel
- ⚙️ settings, 🔔 sound, **—** minimizes, **Clear** empties the feed, ✕ closes the panel
- The panel position, minimized state and sound setting are remembered
- System notifications: enable them in ⚙️ (the browser will ask for permission). They only appear when Discord is hidden or not in focus
- Hover the **Session** and **Ranks** tiles, and the 🪙 coins tile (advisor goal), for extra details

### Troubleshooting

- **Panel is empty:** check that your nickname or ID is in `targets`.
- **Something is not recognized (leaderboard, shop, purchases):** open ⚙️ → **Copy debug**, paste the result into a new issue. Your own names are replaced with `<me>`, but other players' names stay in the text, so review it before posting.

### Disclaimer

Not affiliated with Discord or the bot's authors. Browser scripts that modify the Discord web client may go against Discord's Terms of Service. Use at your own risk.

### License

MIT

---

## Русский

Панель-оверлей для Discord-бота **Snowball Bot**. Скрипт читает ответы бота в чате и показывает:

- снежки, монеты, точность и шанс попадания
- кулдауны `/throw` и `/collect` с полосками прогресса
- карточки `/stats`, магазина и покупки улучшений
- карточки команд как в Discord: «Sending…» → «thinking» → результат, обновляются на месте с анимацией и временем ответа
- лидерборды (most hits / coins / pelted) с твоим местом, изменением ранга и расстоянием до топа
- серии попаданий, точность за сессию, монеты в минуту и график последних 20 бросков
- советник по магазину: что можно купить сейчас, следующая цель и примерно сколько осталось до покупки
- оповещения о готовых кулдаунах: мигание вкладки, звук и системные уведомления (по желанию)
- панель настроек ⚙️; настройки и прогресс (рекорд серии, ранги, данные магазина) запоминаются между сессиями

Скрипт только **читает** страницу. Он ничего не отправляет и ничего не нажимает за тебя.

### Установка

**Вариант A: Tampermonkey (рекомендуется, запускается сам)**
1. Установи [Tampermonkey](https://www.tampermonkey.net/) для своего браузера.
2. Открой скрипт: [snowball-tracker.user.js](https://raw.githubusercontent.com/Menofol/snowball-tracker/main/snowball-tracker.user.js)
3. Tampermonkey покажет страницу установки. Нажми **Install** («Установить»).
4. Открой Discord в браузере (`discord.com`) и перезагрузи страницу.

Tampermonkey также сам проверяет обновления.

**Вариант B: консоль браузера (временно, до перезагрузки страницы)**
1. Открой Discord в браузере и нажми `F12` → **Console**.
2. Скопируй содержимое `snowball-tracker.user.js` (без заголовка `// ==UserScript==`) и вставь. Нажми Enter.
   Если браузер ругается на вставку, сначала напиши `allow pasting`.

### Настройка (обязательно, один раз)

Нажми кнопку **⚙️** в шапке панели, впиши свои имена и нажми **Save**. При первом запуске панель настроек откроется сама.

`Your names / IDs` — список через запятую из строк, которые встречаются в ответах бота **тебе**: имя пользователя, отображаемое имя, ID. Регистр не важен. Без этого панель не будет ловить твои сообщения.

Настройки хранятся в твоём браузере, поэтому обновления скрипта с GitHub их **не стирают**. Ничего никуда не отправляется.

### Использование

Просто играй. Один раз вызови `/stats`, чтобы панель подхватила твои цифры, и один раз открой магазин улучшений, чтобы советник знал цены.

Сообщения, которые уже были в канале на момент запуска скрипта, считаются историей и не учитываются. Считаются только новые.

- Шапку можно перетаскивать
- ⚙️ настройки, 🔔 звук, **—** сворачивает, **Clear** очищает ленту, ✕ закрывает панель
- Положение панели, свёрнутость и звук запоминаются
- Системные уведомления включаются в ⚙️ (браузер спросит разрешение). Они появляются только когда Discord скрыт или не в фокусе
- Наведи курсор на плитки **Session**, **Ranks** и на плитку монет 🪙 (цель советника), чтобы увидеть подробности

### Если что-то не работает

- **Панель пустая:** проверь, что твой ник или ID есть в `targets`.
- **Что-то не распознаётся (лидерборд, магазин, покупки):** открой ⚙️ → **Copy debug** и вставь результат в новый issue. Твои имена в тексте заменяются на `<me>`, но имена других игроков остаются, поэтому перед отправкой просмотри текст.

### Отказ от ответственности

Проект не связан с Discord и авторами бота. Скрипты, меняющие веб-клиент Discord, могут нарушать Условия использования Discord. Используй на свой риск.

### Лицензия

MIT
