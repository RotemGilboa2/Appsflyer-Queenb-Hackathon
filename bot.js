require("dotenv").config();
const OpenAI = require("openai");

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

// --- Mock fallbacks

function mockTopicTitle(firstMessage = "") {
  const clean = firstMessage.trim();
  if (!clean) return "פנייה חדשה";
  return clean.split(/\s+/).slice(0, 4).join(" ");
}

function mockBotReply(userMessage = "") {
  const msg = userMessage.toLowerCase();
  if (msg.includes("עוקב") || msg.includes("פחד") || msg.includes("מסוכן")) {
    return "אני איתך. נסי לעבור למקום מואר או עם אנשים מסביב, ותספרי לי איפה את בערך. אני כבר מעבירה את הפנייה לליווי.";
  }
  return "אני כאן איתך. את יכולה לפרט קצת מה קורה ואיפה את נמצאת? מלווה תצטרף אלייך בקרוב.";
}

function mockSummarize(history = []) {
  const userMsgs = history.filter((m) => m.sender_id !== "bot" && m.content);
  if (userMsgs.length === 0) {
    return "סיכום אוטומטי: המשתמשת פתחה פנייה חדשה וממתינה לליווי. טרם נשלחו פרטים נוספים.";
  }
  const snippet = userMsgs
    .slice(-3)
    .map((m) => m.content)
    .join(" | ");
  return `סיכום אוטומטי: המשתמשת פנתה וכתבה: "${snippet}".`;
}

// --- OpenAI functions ---

async function generateTopicTitle(firstMessage = "") {
  const clean = firstMessage.trim();
  if (!clean) return "פנייה חדשה";
  if (!openai) return mockTopicTitle(clean);

  try {
    const res = await openai.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 20,
      messages: [
        {
          role: "system",
          content:
            "תני כותרת קצרה מאוד בעברית (עד 4 מילים, בלי מרכאות ובלי נקודה בסוף) שמתארת את נושא פניית הבטיחות של המשתמשת.",
        },
        { role: "user", content: clean },
      ],
    });
    return res.choices[0]?.message?.content?.trim() || mockTopicTitle(clean);
  } catch (err) {
    console.error("OpenAI generateTopicTitle error:", err.message);
    return mockTopicTitle(clean);
  }
}

async function generateBotReply(userMessage = "", history = []) {
  if (!openai) return mockBotReply(userMessage);

  try {
    const formattedHistory = history
      .filter((m) => m.content)
      .slice(-6)
      .map((m) => ({
        role: m.sender_id === "bot" ? "assistant" : "user",
        content: m.content,
      }));

    const res = await openai.chat.completions.create({
      model: MODEL,
      temperature: 0.5,
      max_tokens: 120,
      messages: [
        {
          role: "system",
          content:
            "את עוזרת בטיחות אישית תומכת ורגועה באפליקציית Safe Night. עני בעברית קצרה, ברורה ומנחמת (עד 2 משפטים). הציעי צעדי בטיחות פשוטים (מקום מואר, אנשים מסביב) והרגיעי שמלווה אנושית תצטרף בקרוב.",
        },
        ...formattedHistory,
        { role: "user", content: userMessage },
      ],
    });
    return res.choices[0]?.message?.content?.trim() || mockBotReply(userMessage);
  } catch (err) {
    console.error("OpenAI generateBotReply error:", err.message);
    return mockBotReply(userMessage);
  }
}

async function summarizeConversation(history = []) {
  const userMsgs = history.filter((m) => m.sender_id !== "bot" && m.content);
  if (userMsgs.length === 0) return mockSummarize(history);
  if (!openai) return mockSummarize(history);

  try {
    const transcript = history
      .filter((m) => m.content)
      .map((m) => `${m.sender_id === "bot" ? "בוט" : "משתמשת"}: ${m.content}`)
      .join("\n");

    const res = await openai.chat.completions.create({
      model: MODEL,
      temperature: 0.2,
      max_tokens: 120,
      messages: [
        {
          role: "system",
          content:
            "כתבי סיכום קצר בעברית (2-3 משפטים) למלווה אנושית שמצטרפת כעת לצ'אט. התחילי ב-\"סיכום אוטומטי: \" והדגישי את המצב, המיקום (אם צוין), ורמת הדחיפות.",
        },
        { role: "user", content: transcript },
      ],
    });
    return res.choices[0]?.message?.content?.trim() || mockSummarize(history);
  } catch (err) {
    console.error("OpenAI summarizeConversation error:", err.message);
    return mockSummarize(history);
  }
}

module.exports = {
  generateTopicTitle,
  generateBotReply,
  summarizeConversation,
};
