<div align="center">

# Toxic MD — WhatsApp Bot

![Node.js](https://img.shields.io/badge/Node.js-20+-brightgreen?style=flat-square&logo=node.js)
![Platform](https://img.shields.io/badge/Platform-WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white)
![Multi-Device](https://img.shields.io/badge/Multi--Device-Supported-blue?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-orange?style=flat-square)
![Status](https://img.shields.io/badge/Status-Active-success?style=flat-square)
![Version](https://img.shields.io/badge/Version-1.4.4-blue?style=flat-square)

**A fast WhatsApp multi-device bot for group control, automation, AI chat, media editing and fun commands.**

<img src="https://github.com/johntezali56/UltraTech-MD/blob/main/UltraCore/ultramd.jpg" width="100%" />

[![Changelog](https://img.shields.io/badge/Changelog-View%20all%20versions-blue?style=for-the-badge)](CHANGELOG.md)

</div>

---

Toxic-MD is a WhatsApp bot you run yourself. It manages groups, automates the boring stuff, protects your chats, and comes with a big set of utility and fun commands. It is built on [UltraTech Baileys](https://github.com/johntezali56/Baileys) — a fork of the Baileys WhatsApp Web API — so it stays connected without constant QR scanning.

Every version and what changed in it lives in the [CHANGELOG](CHANGELOG.md).

<details>
<summary>Read this README in your language</summary>

This README is in English by default. Full translations live in the [`Langs/`](Langs) folder:

| Language | Link |
|---|---|
| Swahili | [Read the Swahili (Kiswahili) README](Langs/sw.md) |
| Spanish | [Read the Spanish (Español) README](Langs/es.md) |
| French | [Read the French (Français) README](Langs/fr.md) |
| German | [Read the German (Deutsch) README](Langs/de.md) |
| Portuguese | [Read the Portuguese (Português) README](Langs/pt.md) |
| Arabic | [Read the Arabic (العربية) README](Langs/ar.md) |
| Hindi | [Read the Hindi (हिन्दी) README](Langs/hi.md) |
| Chinese | [Read the Chinese (中文) README](Langs/zh.md) |
| Japanese | [Read the Japanese (日本語) README](Langs/ja.md) |
| Korean | [Read the Korean (한국어) README](Langs/ko.md) |
| Russian | [Read the Russian (Русский) README](Langs/ru.md) |
| Turkish | [Read the Turkish (Türkçe) README](Langs/tr.md) |
| Indonesian | [Read the Indonesian (Bahasa Indonesia) README](Langs/id.md) |
| Hausa | [Read the Hausa README](Langs/ha.md) |
| Yoruba | [Read the Yoruba (Yorùbá) README](Langs/yo.md) |
| Amharic | [Read the Amharic (አማርኛ) README](Langs/am.md) |

Change the bot's reply language anytime with: `.language <code>` (owner only)

</details>

---
### ULTRATECH MD NEW MENU
<img src="https://github.com/johntezali56/UltraTech-MD/blob/main/Ultratechmenu.jpg" width="100%" />


 ---

## Why ULTRA MD?

| Feature | Details |
|---|---|
| Multi-device support | No constant QR scanning required |
| Fast and stable | Optimized for continuous uptime |
| Easy deployment | Works on any hosting platform |
| Beginner friendly | Simple setup, clear documentation |
| Highly customizable | Flexible prefix, modes, settings and languages |
| AI-powered | Auto AI chat with Groq/Llama |
| Group protection | Anti-link, anti-badword, anti-group-status, anti-delete, view-once recovery and more |
| Multi-language | 17 languages supported |
| Auto reports | Daily group stats posted to group status |

---

## Deploy UltraTech-MD

Choose one hosting provider below. Each provider has its own deployment process. Use **Node.js 22.5 or newer** and keep your WhatsApp session and API keys private.

### Before deploying

- **Required:** set `NUMBER` to your WhatsApp number with country code, digits only (no `+`).
- **Optional:** set `SESSION` if you already have a supported session bundle. Leave it blank if you plan to pair after deployment.
- **Owner and bot settings:** `NAME`, `MODE`, `PRESENCE`, `PREFIX`, `BOT_NAME`, `DEVICE`, and `TZ`.
- **Optional integrations:** AI and service keys such as `GROQ_API_KEY`, `GEMINI_API_KEY`, `GROK_KEY`, `NYX_API_KEY`, and `REPLICATE_API_TOKEN`.

See the complete variable list in [`env/.env.example`](env/.env.example). Hosting dashboards pass environment variables to the bot through `process.env`; the bot's environment loader supports these platform-provided values. Never publish your real `SESSION`, phone number, or API keys in a public commit.

---

### 1. Heroku

<div align="left">

[![Deploy to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://www.heroku.com/deploy?template=https://github.com/johntezali56/UltraTech-MD)

</div>

1. 🔗 Tap **Deploy to Heroku** and sign in to your Heroku account.
2. 🛠️ Choose an app name and region.
3. ⚙️ On the configuration screen, fill in the environment fields before deployment:
   - `NUMBER` — your WhatsApp number with country code, digits only.
   - `NAME` — owner display name.
   - `MODE` — use `private` or `public`.
   - `PREFIX` — command prefix, normally `.`.
   - `BOT_NAME` — the name shown by the bot.
   - `SESSION` — optional; leave blank if you will pair after deployment.
4. 🔐 Add any optional API keys you want to use, then click **Deploy**.
5. 🚀 When the build finishes, open the app logs and follow the pairing instructions.

The Heroku deployment manifest is `app.json`. Heroku uses it to show the configuration fields before creating the app. If you change a value later, edit it under the app's **Settings → Config Vars** and restart the app.

---

### 2. Render

<div align="left">

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/johntezali56/UltraTech-MD)

</div>

1. 🔗 Tap **Deploy to Render**.
2. 🛠️ Sign in and connect your GitHub account if asked.
3. ⚙️ Render reads the repository's `render.yaml` Blueprint configuration.
4. 🔐 Before creating the service, enter the required `NUMBER` value and optional `SESSION`.
5. 🚀 Add any other values you need under the service's **Environment** settings, using [`env/.env.example`](env/.env.example) as the reference.
6. 📋 Create the service and wait for the build to finish. Check **Logs** if startup fails.

**Important:** use an always-on Render instance for a continuously connected WhatsApp bot. Free web services can spin down after inactivity. The local filesystem can also be reset on redeploy; use a supported session value or persistent storage if you rely on locally stored authentication files.

---

### 3. Railway

<div align="left">

[![Deploy on Railway](https://img.shields.io/badge/Deploy%20on-Railway-6B4FBB?style=for-the-badge&logo=railway&logoColor=white)](https://railway.com/new)

</div>

1. 🔗 Tap **Deploy on Railway**, then choose **New Project → GitHub Repo**.
2. 🛠️ Connect GitHub and select your fork of `UltraTech-MD`.
3. ⚙️ Choose **Add Variables** before deploying.
4. 🔐 Add `NUMBER` (required) and `SESSION` (optional). Add owner settings and optional API keys from [`env/.env.example`](env/.env.example) as needed.
5. 🚀 Click **Deploy**.
6. 📋 Open the service's **Deployments** and **Logs** to confirm that it starts.

The repository includes `railway.json` with the Node.js 22 build setup, FFmpeg dependency, start command, and session volume configuration. You can edit variables later from the service's **Variables** tab.

---

### 4. Replit

<div align="left">

[![Import to Replit](https://img.shields.io/badge/Import%20to-Replit-F26207?style=for-the-badge&logo=replit&logoColor=white)](https://replit.com/github/johntezali56/UltraTech-MD)

</div>

1. 🔗 Tap **Import to Replit** and sign in.
2. 🛠️ Import the GitHub repository into a new Repl.
3. ⚙️ Open **Secrets** (the lock icon) in the Replit tools.
4. 🔐 Add `NUMBER`, and add `SESSION` if you already have one. Add other owner settings and API keys as required.
5. 🚀 Make sure the Repl uses Node.js 22.5 or newer.
6. 📋 Run the project using `npm start`.
7. ▶️ Check the Console for the startup and pairing instructions.

Use Replit Secrets for private values. Do not paste session data or API keys into source files. For uninterrupted operation, choose a Replit deployment option that supports a continuously running process.

---

### 5. KataBump

<div align="left">

[![Open KataBump](https://img.shields.io/badge/Host%20on-KataBump-5865F2?style=for-the-badge)](https://dashboard.katabump.com/)

</div>

KataBump uses a control panel upload workflow rather than a one-click GitHub deployment.

1. 🔗 **Fork the repository:** [Fork UltraTech-MD](https://github.com/johntezali56/UltraTech-MD/fork).
2. 🛠️ Open your fork and choose **Code → Download ZIP**.
3. ⚙️ Sign in to the [KataBump dashboard](https://dashboard.katabump.com/) and create a **Node.js** server.
4. 🔐 Open the server's [control panel](https://control.katabump.com/) and select **Node.js 22.5 or newer** in the **Startup** tab.
5. 🚀 Open **Files**, upload the ZIP you downloaded, then use **Unarchive/Extract**. Make sure `package.json` and `index.js` are directly in the server's main folder, not buried inside an extra folder.
6. 📋 In the extracted project, open the `env` folder. Copy `env/.env.example` and create a new file beside it named **`.env`**. The resulting path must be `env/.env`.
7. ▶️ Edit `env/.env` and fill in `NUMBER`, `NAME`, and any other settings you need. Add `SESSION` only if you already have a supported session bundle; otherwise leave it blank.
8. 📂 In **Startup**, set the JavaScript entry file to `index.js`. Save the settings.
9. 🧪 Start the server and watch the Console. The panel should install dependencies from `package.json`; if it does not, run `npm install` in the panel terminal, then start again.

**Important:** this project reads its uploaded environment file from `env/.env`. Do not create the file only at the repository root. KataBump's [ZIP upload guide](https://docs.katabump.com/launch-your-bot/upload-via-web/) and [Node.js guide](https://docs.katabump.com/guides/nodejs/) show the panel workflow.

---

### 6. Brevohost

Brevohost deployment should use the provider's Node.js application panel. The exact Brevohost panel URL still needs confirmation before a direct deploy button can be added.

1. 🔗 Fork [UltraTech-MD](https://github.com/johntezali56/UltraTech-MD/fork).
2. 🛠️ In Brevohost, create a **Node.js** application and select **Node.js 22.5 or newer**.
3. ⚙️ If the panel supports GitHub deployment, connect your fork. Otherwise, download your fork using **Code → Download ZIP**, upload the ZIP to the file manager, and extract it.
4. 🔐 Make sure `package.json` and `index.js` are in the application root.
5. 🚀 If Brevohost provides an **Environment Variables** screen, add the values from [`env/.env.example`](env/.env.example) there. Set `NUMBER`; add `SESSION` only if you already have a supported session bundle.
6. 📋 If the panel only supports an environment file, create `env/.env` from `env/.env.example` and edit it. This project reads the file from that exact path.
7. ▶️ Set the startup command to `npm start` (or the entry file to `index.js`), install dependencies if the panel does not do it automatically, then start the application and check its logs.

---

### 7. Other Node.js hosts

For any other provider with a Node.js panel:

1. 🔗 Select **Node.js 22.5 or newer**.
2. 🛠️ Connect your fork or upload and extract the project ZIP.
3. ⚙️ Keep `package.json` and `index.js` in the application root.
4. 🔐 Add the values from [`env/.env.example`](env/.env.example) in the provider's **Environment Variables** screen, if available.
5. 🚀 If the provider only supports an environment file, create `env/.env` from `env/.env.example`.
6. 📋 Use `npm start` as the start command and check the logs after starting.

---

### Pair WhatsApp after deployment

1. 🔗 Open WhatsApp on your phone.
2. 🛠️ Go to **Settings → Linked Devices → Link a Device**.
3. ⚙️ Use the bot's pairing instructions or the [UltraTech Pairing Hub](http://51.68.234.157:20084/) if your deployment directs you there.
4. 🔐 If the platform requires a session value, add the generated supported session to its `SESSION` environment variable and restart the service.

---

## Features

**NEW in 1.4.4 — New GPT**

- Added `.wormgpt` powered by the Nyx WormGPT API. Set `NYX_API_KEY` privately in `env/.env` or your hosting environment.
- Existing `.gpt` and `.grok` integrations are unchanged.

**Also in 1.4.3**

- Update notifications use the UltraTech-MD branded image with image-header buttons instead of a location-style placeholder.
- Feature-folder commands are loaded additively; existing handlers keep priority and the menu count reflects unique registrations.
- The .alive mini-app reports the version from the bot's own package metadata.

### Interactive .alive mini-app

<img src="https://github.com/johntezali56/UltraTech-MD/blob/main/UltraCore/alive.jpg" width="100%" />

**From 1.4.2**

- Improved 18+ image-search parsing with Google/Bing retries and Brave page-link fallback.
- Added video-search fallbacks for supported adult sites and hardened XVIDEOS extraction fallback.
- Added alternate provider categories for random NSFW image commands.

- `.save` saves group statuses and channel posts — reply to one with `.save`, or use `.save <number>` / `.save list`
- `.dgs` deletes any group status by replying to it, even ones the bot never saw
- `.remove <country code>` removes all members with that code in batches of 50
- `.antighost` finds and removes members who haven't spoken in days, with auto-reports and optional auto-kick
- `.chedit` / `.chdel` edit and delete channel posts (owner only)
- The bot tells you in Message Yourself when a newer version is out, at most once a day
- Long `.fetch` results now come as text instead of files

**Automation**

- Auto read messages, auto view status, auto like status
- Custom auto replies, auto AI chat (Groq/Llama), auto bio
- Auto report (daily group stats)

**Group protection and moderation**

- Anti-link — blocks WhatsApp and external links
- Anti-bad word — deletes/warns/kicks for a bad-word list, extensible per group
- Anti-group status — deletes/warns/kicks non-admins who post a group status
- Anti-bot — detects and removes known bot accounts
- Anti-delete — retrieves deleted messages
- View-once media recovery
- Anti-status mention, anti-foreign, anti-demote and anti-promote
- Welcome and goodbye messages (customizable images/text)
- Auto warn and auto kick system

**Useful tools**

- Sticker maker (image / video / GIF), QR code generator
- Media downloader (YouTube, TikTok, IG, FB, etc.) with automatic proxy fallback
- Profile and group info commands, CDN upload
- Language switcher (17 languages)

**Fun commands**

- Random memes, quotes and facts, mini games
- Sports: live scores, fixtures, results and league tables (EPL, La Liga, KPL, NBA and more)
- AI-style chat commands, media editing (brat, trigger, wanted, wasted, etc.)

**System controls**

- Public / private mode toggle, bot ping and status check
- Restart bot command, menu and help commands
- Time-based greetings, multi-platform update support
- Compact SQLite sessions — one small database file instead of thousands of JSON files

---

## For developers

Toxic-MD runs on [UltraTech Baileys](https://github.com/johntezali56/Baileys)). If you want to build your own bot on the same library, here is the connection setup it uses — the same style as the [ULTRATECH PAIRING HUB ](http://51.68.234.157:20084/) site.

<details>
<summary>Connection example (pairing code)</summary>

```js
import makeWASocket, {
  useMultiFileAuthState,
  Browsers,
  makeCacheableSignalKeyStore,
  DisconnectReason,
} from '@whiskeysockets/baileys';
import pino from 'pino';

const { state, saveCreds } = await useMultiFileAuthState('session');

const sock = makeWASocket({
  auth: {
    creds: state.creds,
    keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })),
  },
  logger: pino({ level: 'silent' }),
  browser: Browsers.android('Chrome'),
  syncFullHistory: false,
  markOnlineOnConnect: false,
});

sock.ev.on('creds.update', saveCreds);

sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
  if (qr && !state.creds.registered) {
    const code = await sock.requestPairingCode('2547XXXXXXXX');
    console.log('Pairing code:', code);
  }
  if (connection === 'open') console.log('Connected');
  if (connection === 'close') {
    const loggedOut = lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut;
    if (!loggedOut) console.log('Disconnected — reconnecting...');
  }
});
```

</details>

---

## Safety notice

> Using unofficial WhatsApp APIs may violate WhatsApp's Terms of Service. UltraTech-MD is a self-hosted project. Use it responsibly.

Best practices:

- Use a secondary WhatsApp number, not your primary one
- Enable two-step verification on your account
- Avoid spamming commands or over-automating activity
- Use private mode to reduce visibility and risk

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Session expired | Re-pair your WhatsApp via the pairing link |
| Bot not responding | Check your server/hosting logs for errors |
| Ban warning received | Reduce automation frequency and switch to private mode |

---

## Disclaimer

> All features provided by UltraTech-MD are strictly for **educational purposes only**.
> The developer is not responsible for any misuse, account bans, or violations of WhatsApp's policies that may result from using this bot.

---

<div align="center">

**Toxic-MD**

Simple • Powerful • Multi-Device WhatsApp Bot

*Built by 👑 ali the king 👑*

</div>
