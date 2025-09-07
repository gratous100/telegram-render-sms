console.log("📦 Starting server.js...");
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const fetch = require("node-fetch");
const { sendApprovalRequest } = require("./bot");

const app = express();
const PORT = process.env.PORT || 3000;

let pendingUsers = {}; // store pending codes

app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static("public"));

// Health check
app.get("/", (req, res) => {
  res.send("✅ Server is running.");
});

// Handle SMS code submission
app.post("/sms-login", (req, res) => {
  const code = (req.body.code || "").trim();
  if (!code) return res.status(400).json({ success: false, message: "Code required" });

  pendingUsers[code] = { status: "pending" };
  console.log(`📥 SMS Code Received: ${code}`);

  // send Telegram approval buttons
  sendApprovalRequest(code, "SMS"); // "SMS" used to distinguish type in Telegram

  res.json({ success: true });
});

// Check approval status
app.get("/check-status", (req, res) => {
  const code = (req.query.code || "").trim();
  if (!pendingUsers[code]) return res.json({ status: "unknown" });
  res.json({ status: pendingUsers[code].status });
});

// Update approval status (called by bot)
app.post("/update-status", (req, res) => {
  const code = (req.body.code || "").trim();
  const status = req.body.status;

  console.log("📬 Update Status Received:", code, status);

  if (pendingUsers[code]) {
    pendingUsers[code].status = status;
    console.log(`✅ Status updated for: ${code}`);
    return res.json({ ok: true });
  } else {
    console.log(`❌ Code not found: ${code}`);
    return res.json({ ok: false, message: "Code not found" });
  }
});

// Self-ping to stay awake
setInterval(() => {
  const url = `${process.env.APP_URL}`;
  fetch(url)
    .then(() => console.log("🔁 Pinged self"))
    .catch(err => console.error("⚠️ Ping failed:", err));
}, 30 * 1000);

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
