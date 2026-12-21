import "dotenv/config";
import { REST, Routes, SlashCommandBuilder } from "discord.js";

const { DISCORD_TOKEN, DISCORD_CLIENT_ID, DISCORD_GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !DISCORD_CLIENT_ID) {
  console.error("Set DISCORD_TOKEN and DISCORD_CLIENT_ID in your .env file.");
  process.exit(1);
}

const commands = [
  new SlashCommandBuilder()
    .setName("chat")
    .setDescription("Chat with Clyde")
    .addStringOption(option =>
      option.setName("message")
        .setDescription("What would you like to say?")
        .setRequired(true)
        .setMaxLength(1800)
    ),
  new SlashCommandBuilder()
    .setName("reset")
    .setDescription("Clear your conversation with Clyde"),
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show Clyde's help message")
].map(command => command.toJSON());

const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);

try {
  console.log("Registering Clyde's slash commands...");
  if (DISCORD_GUILD_ID) {
    await rest.put(
      Routes.applicationGuildCommands(DISCORD_CLIENT_ID, DISCORD_GUILD_ID),
      { body: commands }
    );
    console.log("Commands registered to test server.");
  } else {
    await rest.put(
      Routes.applicationCommands(DISCORD_CLIENT_ID),
      { body: commands }
    );
    console.log("Global commands registered. They may take a little while to appear.");
  }
} catch (error) {
  console.error("Command registration failed:", error);
  process.exit(1);
}
