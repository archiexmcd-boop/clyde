# Clyde AI

A community-made, Clyde-inspired Discord app using Discord.js and the Groq API.

## What it does

- `/chat` works through Discord interactions wherever the app is installed and the command is available.
- `/reset` clears your conversation in the current channel.
- `/help` explains the commands.
- In a server where the bot is installed, members can mention Clyde to chat.
- In a bot DM, users can message Clyde directly.
- Conversation history is kept in memory while the process is running. It resets when the bot restarts.

This is not the official Discord Clyde product.

## Requirements

- Node.js 20 or newer
- A Discord application and bot token
- A Groq API key

## 1. Install

```bash
npm install
```

## 2. Configure secrets

Copy `.env.example` to `.env`, then fill in:

- `DISCORD_TOKEN`
- `DISCORD_CLIENT_ID`
- `GROQ_API_KEY`

Optionally set `DISCORD_GUILD_ID` to your own test server ID. If left blank, slash commands are registered globally.

Never share `.env`, bot tokens, or API keys. Do not commit `.env` to GitHub.

## 3. Discord Developer Portal setup

In your Discord application:

1. Open **Bot** and create/reset the bot token.
2. Under **Installation**, enable Guild Install and User Install.
3. For Guild Install, include `bot` and `applications.commands`.
4. For User Install, include `applications.commands`.
5. For a basic server installation, grant the bot Send Messages and Read Message History.
6. In **Bot > Privileged Gateway Intents**, enable **Message Content Intent** if you want mention replies and normal bot DMs. Slash commands do not need this intent.
7. Under **OAuth2 > URL Generator**, select the scopes needed for the install method you want. Use the Installation page's generated install link where possible.

User-installed apps can respond to interactions such as `/chat` in supported contexts. Ordinary message listening and mention replies require the bot to be installed in the server. Discord controls where user-installed commands are available.

## 4. Register commands

```bash
npm run register
```

For faster testing, put your test server ID in `DISCORD_GUILD_ID` before running this command. Remove it later and run the command again to register globally.

## 5. Start Clyde

```bash
npm start
```

Keep the process running to keep the bot online.

## Hosting

Deploy this project to a Node.js host that supports long-running processes. Set the environment variables in the host's Secrets / Variables settings, then use:

- Build command: `npm install`
- Start command: `npm start`

Run `npm run register` once after setting the Discord and Groq secrets. Do not put secrets in source files or GitHub.

## Notes

- Groq's free tier has usage limits and can change. If you hit a limit, wait for the limit to reset or check your Groq console.
- The model is configurable with `GROQ_MODEL`. Choose a currently available chat model from your Groq account.
- This starter stores short conversation history in RAM only; restarting the bot clears it. It does not store conversations in a database.
- Add rate limiting and persistent storage before inviting large numbers of users.
