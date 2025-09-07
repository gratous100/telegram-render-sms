const TelegramBot = require("node-telegram-bot-api");
const fetch = require("node-fetch");

const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID;
const APP_URL = process.env.APP_URL;

// Start bot in polling mode
const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// Send minimal approval request with bold text
function sendApprovalRequest(identifier) {
  const options = {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "✅ Ballaa33", callback_data: `accept|${identifier}` },
          { text: "❌ Nsa Al3fsa", callback_data: `reject|${identifier}` },
        ],
      ],
    },
    parse_mode: "Markdown",
  };

  bot.sendMessage(ADMIN_CHAT_ID, "*Ndewech?!*", options);
}

// Handle button clicks
bot.on("callback_query", async (query) => {
  let [action, identifier] = query.data.split("|");
  identifier = identifier.trim();
  const status = action === "accept" ? "accepted" : "rejected";

  try {
    // Update status on backend
    await fetch(`${APP_URL}/update-status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: identifier, status }),
    });

    await bot.answerCallbackQuery(query.id, {
      text: `✅ You ${status}`,
    });

    await bot.editMessageText(
      `🔐 ${identifier} has been *${status.toUpperCase()}*`,
      {
        chat_id: query.message.chat.id,
        message_id: query.message.message_id,
        parse_mode: "Markdown",
      }
    );
  } catch (err) {
    console.error("❌ Failed to update status:", err);
    bot.sendMessage(ADMIN_CHAT_ID, `⚠️ Error updating status`);
  }
});

// Start command
bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id, "✅ Bot is running and waiting for approvals.");
});

module.exports = { sendApprovalRequest };


