import "dotenv/config";
import OpenAI from "openai";
import {
  Client,
  Events,
  GatewayIntentBits,
  Partials,
  MessageFlags
} from "discord.js";

const required = ["DISCORD_TOKEN", "GROQ_API_KEY"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(", ")}`);
  console.error("Copy .env.example to .env and fill in the values.");
  process.exit(1);
}

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

const MAX_HISTORY = Math.max(2, Number(process.env.MAX_HISTORY_MESSAGES || 12));
const MAX_OUTPUT_TOKENS = Math.max(100, Number(process.env.MAX_OUTPUT_TOKENS || 700));
const conversations = new Map();

const SYSTEM_PROMPT = `You are Clyde, a friendly, casual AI assistant for Discord.
You are inspired by the helpful, approachable feel of Discord's former Clyde bot,
but you are an independent community-made assistant and must never claim to be
the official Discord Clyde or an official Discord employee.
Be natural, concise, useful, and lightly humorous when appropriate.
Use plain text or simple Discord Markdown. Do not pretend to have abilities you lack.
If asked who made you, say you are a community-made Clyde-inspired bot.`;

function conversationKey(message) {
  // Keep each person's conversation separate in each server/channel.
  return `${message.guildId || "dm"}:${message.channelId}:${message.author.id}`;
}

async function askClyde(key, prompt) {
  const history = conversations.get(key) || [];
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history,
    { role: "user", content: prompt }
  ];

  const completion = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
    messages,
    temperature: 0.8,
    max_tokens: MAX_OUTPUT_TOKENS
  });

  const answer = completion.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error("The AI returned an empty response.");

  const updated = [
    ...history,
    { role: "user", content: prompt },
    { role: "assistant", content: answer }
  ].slice(-MAX_HISTORY);
  conversations.set(key, updated);
  return answer;
}

async function sendLongReply(channel, text) {
  const chunks = text.match(/[\s\S]{1,1900}/g) || ["I couldn't create a response."];
  for (const chunk of chunks) await channel.send(chunk);
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Clyde is online as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "reset") {
    const key = `${interaction.guildId || "dm"}:${interaction.channelId}:${interaction.user.id}`;
    conversations.delete(key);
    await interaction.reply({
      content: "Conversation cleared. Fresh start!",
      flags: MessageFlags.Ephemeral
    });
    return;
  }

  if (interaction.commandName === "help") {
    await interaction.reply({
      content: [
        "**Hey! I'm Clyde.**",
        "• `/chat message:` Chat with me.",
        "• `/reset` Clear your conversation with me.",
        "• `/help` Show this help message.",
        "You can also mention me in a server where I'm installed."
      ].join("\n"),
      flags: MessageFlags.Ephemeral
    });
    return;
  }

  if (interaction.commandName === "chat") {
    const prompt = interaction.options.getString("message", true);
    await interaction.deferReply();
    try {
      const key = `${interaction.guildId || "dm"}:${interaction.channelId}:${interaction.user.id}`;
      const answer = await askClyde(key, prompt);
      await interaction.editReply(answer.slice(0, 2000));
    } catch (error) {
      console.error("Groq request failed:", error);
      await interaction.editReply("Sorry, I couldn't reach my AI service just now. Please try again in a moment.");
    }
  }
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;

  const mentioned = client.user && message.mentions.has(client.user);
  const isDirectMessage = !message.guild;
  if (!mentioned && !isDirectMessage) return;

  // Only answer normal DMs when the bot is directly messaged.
  // For server messages, require an explicit mention to avoid interrupting chats.
  let prompt = message.content;
  if (client.user) {
    prompt = prompt.replace(new RegExp(`<@!?${client.user.id}>`, "g"), "").trim();
  }
  if (!prompt) prompt = "Hey Clyde!";

  await message.channel.sendTyping().catch(() => {});
  try {
    const key = conversationKey(message);
    const answer = await askClyde(key, prompt);
    await sendLongReply(message.channel, answer);
  } catch (error) {
    console.error("Groq request failed:", error);
    await message.reply("Sorry, I couldn't reach my AI service just now. Please try again in a moment.");
  }
});

client.login(process.env.DISCORD_TOKEN);
