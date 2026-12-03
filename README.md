# ❄️ Snowball Tracker for Discord

🇬🇧 [English](#english) · 🇷🇺 [Русский](#русский)

---

## English

A live overlay panel for the Discord **Snowball Bot**. It reads the bot's replies in your chat and shows:

- Snowballs, coins, accuracy and hit chance
- `/throw` and `/collect` cooldowns with progress bars
- Cards for `/stats`, the upgrade shop and upgrade purchases
- Leaderboards (most hits / coins / pelted) with your rank, rank changes and distance to the top
- Hit streaks, session accuracy, coins per minute and a chart of your last 20 throws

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

### Configure (required)

Open the script and edit the top of it:

```js
const CFG = { targets: ["your_nickname", "your_user_id", "your_server_nick"], throwCd: 3, collectCd: 14, maxCards: 100 };
```

`targets` is a list of strings that appear in the bot's replies to **you** (username, display name, user ID). Matching is case-insensitive. Without this the panel will not pick up your messages.

With Tampermonkey: open the Tampermonkey dashboard, click the script, edit `targets`, and save (`Ctrl+S`). Note that a script update from GitHub can overwrite your edit, so you may prefer to turn off auto-update for this script.

### Usage

Just play. Run `/stats` once so the panel picks up your numbers, and open the upgrade shop once so the 🛒 hint knows the prices.

- Drag the header to move the panel
- 🔔 toggles sound, **—** minimizes, **Clear** empties the feed, ✕ closes the panel
- Hover the **Session** and **Ranks** tiles for extra details

### Troubleshooting

- **Panel is empty:** check that your nickname or ID is in `targets`.
- **Leaderboard not parsed:** open the console (`F12`), look for a line starting with `[sb]`, and open an issue with that text.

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
- лидерборды (most hits / coins / pelted) с твоим местом, изменением ранга и расстоянием до топа
- серии попаданий, точность за сессию, монеты в минуту и график последних 20 бросков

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

### Настройка (обязательно)

Открой скрипт и поменяй его начало:

```js
const CFG = { targets: ["your_nickname", "your_user_id", "your_server_nick"], throwCd: 3, collectCd: 14, maxCards: 100 };
```

`targets` — список строк, которые встречаются в ответах бота **тебе** (имя пользователя, отображаемое имя, ID). Регистр не важен. Без этого панель не будет ловить твои сообщения.

В Tampermonkey: открой панель управления Tampermonkey, нажми на скрипт, поправь `targets` и сохрани (`Ctrl+S`). Учти, что обновление скрипта с GitHub может перезаписать твою правку, поэтому для этого скрипта лучше отключить автообновление.

### Использование

Просто играй. Один раз вызови `/stats`, чтобы панель подхватила твои цифры, и один раз открой магазин улучшений, чтобы подсказка 🛒 знала цены.

- Шапку можно перетаскивать
- 🔔 включает звук, **—** сворачивает, **Clear** очищает ленту, ✕ закрывает панель
- Наведи курсор на плитки **Session** и **Ranks**, чтобы увидеть подробности

### Если что-то не работает

- **Панель пустая:** проверь, что твой ник или ID есть в `targets`.
- **Лидерборд не распознан:** открой консоль (`F12`), найди строку, начинающуюся с `[sb]`, и создай issue с этим текстом.

### Отказ от ответственности

Проект не связан с Discord и авторами бота. Скрипты, меняющие веб-клиент Discord, могут нарушать Условия использования Discord. Используй на свой риск.

### Лицензия

MIT
