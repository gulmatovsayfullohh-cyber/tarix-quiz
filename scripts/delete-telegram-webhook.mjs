import fs from "fs";
import path from "path";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    if (!process.env[trimmed.slice(0, index).trim()]) {
      process.env[trimmed.slice(0, index).trim()] = trimmed.slice(index + 1).trim();
    }
  }
}

loadEnvLocal();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error("Set TELEGRAM_BOT_TOKEN.");
  process.exit(1);
}
const response = await fetch(`https://api.telegram.org/bot${token}/deleteWebhook`, {
  method: "POST",
});
const data = await response.json();
if (!response.ok || !data.ok) {
  console.error("Webhook deletion failed:", data.description || response.status);
  process.exit(1);
}
console.log("Telegram webhook deleted.");
