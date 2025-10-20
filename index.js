import express from "express";
import axios from "axios";

const app = express();
app.use(express.json());

const LINE_TOKEN = process.env.LINE_TOKEN || "JDKgIgI2SlCJ9HhL289Ul9vjEeH/ipg/iqggA0Yl1tO3rRprkpUsX4GBl1beh7n8q9QahO6/y4tpJfm9W+530EQMyf3TTfXbsBMp9jkIGSEiyfwbNbyuAXCFxTthp9JV2T0Z89vltlgzkBvml+WG5AdB04t89/1O/w1cDnyilFU=;
const GROUP_ID = process.env.GROUP_ID || "'C6a5afe555538af7aaff02712b5354954' },";

async function sendToLine(text, replyToken = null) {
  const payload = replyToken
    ? { replyToken, messages: [{ type: "text", text }] }
    : { to: GROUP_ID, messages: [{ type: "text", text }] };

  try {
    await axios.post(
      `https://api.line.me/v2/bot/message/${replyToken ? "reply" : "push"}`,
      payload,
      { headers: { "Content-Type": "application/json", Authorization: `Bearer ${LINE_TOKEN}` } }
    );
  } catch (err) {
    console.error("❌ Error sending message:", err.response?.data || err.message);
  }
}

async function getStockPrice(symbol) {
  try {
    const res = await axios.get(`https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbol}`);
    const data = res.data.quoteResponse.result[0];
    if (!data) return `ไม่พบข้อมูลหุ้น ${symbol}`;
    const name = data.shortName || symbol;
    const price = data.regularMarketPrice;
    const change = data.regularMarketChange.toFixed(2);
    const percent = data.regularMarketChangePercent.toFixed(2);
    return `📊 ${name} (${symbol})\nราคา: ${price}\nเปลี่ยนแปลง: ${change} (${percent}%)`;
  } catch {
    return `⚠️ ไม่สามารถดึงข้อมูลหุ้น ${symbol} ได้`;
  }
}

app.post("/webhook", async (req, res) => {
  const events = req.body.events;
  for (const event of events) {
    if (event.type === "message" && event.message.type === "text") {
      const text = event.message.text.trim().toUpperCase();

      if (text.startsWith("หุ้น")) {
        const symbol = text.replace("หุ้น", "").trim() || "AAPL";
        const result = await getStockPrice(symbol);
        await sendToLine(result, event.replyToken);
      } else {
        await sendToLine("พิมพ์ว่า: หุ้น <ชื่อย่อ> เช่น หุ้น PTT หรือ หุ้น AAPL", event.replyToken);
      }
    }
  }
  res.sendStatus(200);
});

app.get("/", (req, res) => res.send("✅ LINE Stock Bot is running"));
app.listen(10000, () => console.log("🚀 Server running on port 10000"));
