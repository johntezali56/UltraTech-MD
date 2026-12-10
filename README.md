<div align="center">

# UltraTech-MD — WhatsApp Bot

![Node.js](https://img.shields.io/badge/Node.js-22%2B-brightgreen?logo=node.js)
![WhatsApp](https://img.shields.io/badge/WhatsApp-Multi--Device-25D366?logo=whatsapp&logoColor=white)
![Version](https://img.shields.io/badge/Version-1.3.6-blue)

**A self-hosted WhatsApp multi-device bot for group management, automation, media tools and chat utilities.**

<img src="./UltraCore/ultramd.jpg" width="100%" />

</div>

---

## Requirements

- Node.js **22.5 or newer** and npm.
- A WhatsApp account to link to the bot.
- A host that permits long-running Node.js processes and outbound connections.
- Persistent storage for the `Session/` directory and other runtime data.
- FFmpeg and the native build tools required by optional media features.

## Quick start

1. Download this repository using **Code → Download ZIP**, or clone it:
   ```bash
   git clone https://github.com/johntezali56/UltraTech-MD.git
   cd UltraTech-MD
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the example configuration and edit it:
   ```bash
   cp env/.env.example env/.env
   ```
4. Set your owner number and other required values in `env/.env`, or configure them in your hosting provider's environment-variable panel.
5. Set `DEVELOPER_NUMBER` in your private host variables to the authorized developer WhatsApp number (digits only). If it is blank, the configured bot owner number is used for first-time setup. Every command in the Developer Menu, including `.dev`, `.shell`, `.ultratechai`, and `.setenv`, is private to that authorized number.
6. Start the bot:
   ```bash
   npm start
   ```

The package start command runs **`index.js`**. Keep `index.js` as the deployment entry point; it loads the project bootstrap process. The bot creates its runtime `Session/` directory as needed.

## AI features

Groq-powered commands require `GROQ_KEY_1` (or `GROQ_API_KEY`). The private `.ultratechai` GitHub assistant also needs `GITHUB_TOKEN` for repository actions. AI song generation uses a separate Replicate token in `REPLICATE_API_TOKEN`. You can update approved API-key values from a private chat with `.setenv KEY value` and inspect configured key names with `.setenv status`; values are never echoed and the command attempts to delete the message containing the secret. Prefer your hosting provider's private environment panel when available, because platform variables override `env/.env`. Never send secrets in a group or commit them to GitHub.

## Public maintenance commands

- `.update` checks for and applies the latest bot release. Updates are rate-limited and preserve the private environment, WhatsApp session and database files.
- `.restart` asks for `.restart confirm` before restarting the shared bot.

## WhatsApp session

Set `SESSION` to the complete supported session bundle if you already have one. Otherwise, leave it blank only if you intend to pair using the bot's supported pairing flow. Do not paste session data, API keys, or passwords into GitHub issues or commit them to the repository.

Use `env/.env.example` as the variable reference. The menu-font selector accepts either its name or its list number (for example, `.menutheme 3` selects **Bold Italic**); `.menutheme list` shows the numbered list and `.menutheme reset` restores Bold Serif. This setting does not change `.menustyle`. At minimum, configure the WhatsApp owner number (`NUMBER`) and the session/pairing settings required by your deployment. Environment variables configured in the host dashboard should be used instead of uploading a private `.env` file.

## Hosting installation guides

All hosts must support Node.js 22+, long-running processes, outbound WhatsApp connectivity, and persistent storage for authentication/runtime data. Use **`npm install`** as the build/install command and **`npm start`** as the start command unless the provider's instructions require an equivalent command.

### KataBump

1. Create a Node.js server in your KataBump panel.
2. Choose Node.js 22 or newer.
3. Upload this repository ZIP and extract it so `package.json`, `index.js`, and `UltraCore/` are at the server's project root.
4. Add the required values from `env/.env.example` in the panel's environment-variable settings. If the panel requires a file, create `env/.env` privately; never upload a real `.env` to GitHub.
5. Set the startup command to `npm start` (or `node index.js`).
6. Enable persistent storage for `Session/` and other runtime data, then start the server and inspect its logs.

Check the host's current policy and technical limits before deployment. Confirm it permits WhatsApp Web/Baileys connections and persistent storage; successful Node.js hosting alone does not guarantee compatibility.

### Railway

1. Create a Railway project and deploy from your GitHub repository.
2. Set the service start command to `npm start` if it is not detected automatically.
3. Add the required variables from `env/.env.example` in the Railway **Variables** panel.
4. Attach persistent storage for the bot's `Session/` directory and other required runtime data.
5. Deploy once, then check the deployment logs. Do not run multiple replicas against the same WhatsApp session.

### Render

1. Create a **Web Service** from your GitHub repository.
2. Use Node.js 22+, `npm install` as the build command, and `npm start` as the start command.
3. Add the required environment variables in the Render dashboard.
4. Configure persistent storage for `Session/` and any other runtime files before pairing.
5. Confirm the service remains running continuously. Free services may sleep and ephemeral filesystems are not suitable for persistent WhatsApp authentication.

### Heroku

1. Create a Heroku app and connect the repository, or deploy it using the Heroku CLI.
2. The included `Procfile` starts the app with `npm start`.
3. Add the required settings under **Settings → Config Vars**.
4. Deploy and inspect the build/runtime logs.

Heroku dyno filesystems are ephemeral. Do not rely on local session files surviving restarts. Use durable external storage for every required session/runtime path before using this host for a persistent deployment.

### VPS / Ubuntu

1. Install Node.js 22+ and the system packages needed by your selected features (including FFmpeg where required).
2. Clone or upload the repository, then enter the project directory.
3. Run `npm install`.
4. Create `env/.env` from `env/.env.example` and fill in your private configuration.
5. Run `npm start`. For unattended production use, run it under a process manager such as PM2 or systemd.
6. Back up the session and database data securely. Run only one instance per WhatsApp session.

### Docker

Build and run the included Dockerfile:
```bash
docker build -t ultratech-md .
docker run -d --name ultratech-md \
  --env-file env/.env \
  -v ultratech-session:/app/Session \
  -p 20084:20084 \
  ultratech-md
```
Adjust the exposed port to match your configured `PORT`, and mount any other runtime-data directories that need persistence.

### Other Node.js hosting providers

1. Create a Node.js service using Node.js 22 or newer.
2. Upload/extract the repository or connect the GitHub repository.
3. Set the install command to `npm install`.
4. Set the start command to `npm start` (equivalent to `node index.js`).
5. Add the required environment variables from `env/.env.example`.
6. Enable persistent storage for `Session/` and other runtime data.
7. Ensure the host allows long-running processes, outbound WhatsApp connectivity, required native dependencies, and a single active instance per WhatsApp account.


## Pairing website

Open the pairing page exposed by your running bot host at **`https://YOUR-BOT-HOST/pair`** (replace the host with your deployed bot's domain and use the port/path configured by your host). The bot's pairing route is served by the application; it is not a separate public domain in this repository. Complete pairing, then keep the generated session private. Never paste session credentials into chat or commit them.

## Source and forks

- **UltraTech-MD:** https://github.com/johntezali56/UltraTech-MD
- **Baileys fork used by this bot:** https://github.com/xhclintohn/Baileys/tree/test

## Deployment platforms

All deployments need Node.js **22.5+**, npm, a continuously running Node process, outbound WhatsApp connectivity, and persistent storage for `Session/` and runtime databases. Add values from `env/.env.example` as private environment variables. Do not run multiple replicas against one WhatsApp session.

| Host | Icon | Install / build | Start | Important requirement |
|---|---|---|---|---|
| **KataBump** | 🟦 | `npm install` | `npm start` | Node.js 22.5+, persistent project/session storage, outbound connections |
| **Railway** | 🚂 | `npm install` | `npm start` | Attach a persistent volume for `Session/`; use one replica |
| **Render** | 🟣 | `npm install` | `npm start` | Paid persistent disk recommended; free instances may sleep |
| **Heroku** | 🟪 | Buildpacks / `npm install` | `npm start` (Procfile) | Dyno filesystem is ephemeral; configure durable external storage before pairing |
| **Ubuntu VPS** | 🐧 | `npm install` | `npm start` (PM2/systemd recommended) | Node.js 22.5+, persistent disk, FFmpeg for applicable media tools |
| **Docker** | 🐳 | `docker build -t ultratech-md .` | `docker run` with persistent volume | Mount `/app/Session` and expose the configured `PORT` |

### Termux installation (Android)

1. Install **Termux** from F-Droid or the official Termux GitHub releases (avoid outdated Play Store builds).
2. Open Termux and update packages:
   ```bash
   pkg update && pkg upgrade -y
   pkg install nodejs-lts git python make clang ffmpeg -y
   ```
3. Clone the repository and enter it:
   ```bash
   git clone https://github.com/johntezali56/UltraTech-MD.git
   cd UltraTech-MD
   ```
4. Install Node dependencies:
   ```bash
   npm install
   ```
5. Create your private config from the template and edit it:
   ```bash
   cp env/.env.example env/.env
   nano env/.env
   ```
6. Start the bot:
   ```bash
   npm start
   ```

Keep Termux open and prevent Android battery optimization from stopping it. Termux is suitable for testing/personal use; Android background restrictions and device sleep can interrupt a 24/7 bot.

## Contact and support

- **Project / issue tracker:** https://github.com/johntezali56/UltraTech-MD/issues
- **Maintainer profile:** https://github.com/johntezali56

## Configuration and privacy

- `env/.env.example` is the safe configuration template.
- `env/.env` is local/private and must never be committed.
- `Session/` contains private WhatsApp authentication data; never share it.
- Keep API keys, database credentials, and session bundles out of public repositories and screenshots.
- Use a secondary WhatsApp number where possible and follow WhatsApp's terms and applicable laws.

## Project structure

- `index.js` — stable application entry point.
- `bootstrap.js` — startup supervisor loaded by `index.js`.
- `package.json` — dependencies and npm scripts.
- `env/` — environment configuration templates and hosting settings.
- `UltraCore/` — engine, commands, language resources and runtime features.
- `UltraCore/runtime/` — main message dispatcher and command runtime.
- `UltraCore/runtime-features/` — automation and AI event features.
- `Session/` — generated private runtime authentication data; not included in source control.

## Features

- WhatsApp multi-device connection and pairing.
- Group administration and moderation tools.
- Automation and configurable bot modes.
- Media utilities, downloads, stickers and QR tools.
- Language and command menu support.
- Optional AI-related commands/features, depending on configured providers and keys.

## Troubleshooting

| Issue | What to check |
|---|---|
| Bot does not start | Confirm Node.js 22+, run `npm install`, and inspect the host logs. |
| Bot repeatedly restarts | Check startup logs, environment variables, memory limits and host process policy. |
| Session is not retained | Confirm `Session/` is on persistent storage and only one instance uses it. |
| Media feature fails | Confirm FFmpeg and required native dependencies are available. |
| Pairing page is unavailable | Confirm the configured `PORT` is exposed by the host. |

## Disclaimer

UltraTech-MD is an independently maintained, self-hosted project. It uses unofficial WhatsApp connectivity software. Use it responsibly and understand that automation or unofficial clients may carry account and service risks. The project maintainers are not responsible for misuse or account restrictions.

---

**UltraTech-MD v1.3.6**

## Release download

**UltraTech-MD v1.3.9 — ZIP source package:** [Download the latest ZIP](https://github.com/johntezali56/UltraTech-MD/archive/refs/heads/main.zip)

[View the repository](https://github.com/johntezali56/UltraTech-MD) · [View issues](https://github.com/johntezali56/UltraTech-MD/issues)
