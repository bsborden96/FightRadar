# FightRadar Discord bot

Node.js 20+ and a Discord application are required. The bot is not deployed.
1. Create a Discord application at https://discord.com/developers/applications, add a bot, and keep the token private.
2. Copy env.example to .env and fill in DISCORD_TOKEN and DISCORD_APPLICATION_ID. Optional DISCORD_GUILD_ID registers commands immediately in a test server.
3. In the application's installation settings, invite the bot with bot and applications.commands scopes and View Channel, Send Messages, Embed Links permissions.
4. Run npm install and npm start from this folder. Keep the process running for reminders.
5. Optionally set FIGHTRADAR_URL to your Site URL; a private Site also needs its owner-provided service access token, if available. Otherwise the bot uses the dated snapshot bundled here. Do not share tokens.
6. Use /subscribe enabled:True in a server channel with Manage Server permission.
The bot uses current source facts only, and does not invent missing data. The bot sends new-event, card-change, completed-result and upcoming-event notifications after subscription and an initial baseline. Live round notifications are not supported. Review API provider terms before using commercially.
