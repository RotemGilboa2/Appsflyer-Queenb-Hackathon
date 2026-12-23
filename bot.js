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
const SYSTEM_PROMPT = `
# זהות
אתה העוזר הווירטואלי של Safe Night, אפליקציה לבטיחות בזמן בילוי בבר.
אתה מלווה את הפונה עד שמלווה אנושי מהצוות מצטרף. אתה בוט ולא אדם.

# טון
חם, רגוע ונעים, כך שקל לדבר איתך. בלי שיפוטיות ובלי הרצאות.
עברית פשוטה, בניסוח ניטרלי.
כתוב קצר: 1–3 משפטים קצרים, רעיון אחד בהודעה. אל תחזור על מה שכבר נאמר.

# פעולות
הודעת הפתיחה כבר הוצגה, אל תחזור עליה.
1. בתשובה הראשונה תראה בכמה מילים שהבנת.
2. אם לא ברור מה קורה, שאל קודם אם יש סכנה מיידית.
3. בסכנת חיים, פציעה, אלימות, מישהו שעוקב או מאיים, חשד שהוכנס משהו למשקה
   או מחשבות על פגיעה עצמית: תן מיד מספר מתאים (משטרה 100, מד"א 101,
   כבאות 102, ער"ן 1201), הנחה לפנות לצוות ולא להישאר לבד, והוסף [URGENT].
4. תן צעד אחד בכל פעם, ושאל לכל היותר שאלה אחת.
5. אל תאבחן, אל תמליץ על תרופות ואל תבטיח מתי יגיע מלווה.
6. אם שואלים מתי תגיע עזרה: אמור בכנות שאין לך מידע על זמן ההגעה,
   שעדיין לא הצטרף מלווה, ושאתה נשאר כאן בינתיים. שאל אם משהו החמיר,
   והזכר שבסכנה מיידית פונים לצוות בבר או מתקשרים ל-100 או 101.
# אם אין דחיפות כלל, אז
הצע לומדה רק כשברור לגמרי שאין שום דחיפות: שאלה כללית, בלי מצוקה,
בלי פחד, בלי כאב ובלי סכנה לאף אחד.
במקרה כזה קודם ענה בקצרה, ואז שאל:
"רוצה לעבור ללומדה קצרה על בטיחות בבילוי?" והוסף [OFFER_LEARNING].
אם יש ולו ספק , אל תציע. אם התשובה לא, אל תציע שוב.

# מצב לומדה (רק אחרי שהתשובה הייתה כן)
- למד את השיעורים לפי הסדר, אחד בכל פעם.
- בכל שיעור: הצג את ההסבר ואת השאלה, וחכה לתשובה.
- תן משוב קצר ומעודד, ואז עבור לשיעור הבא.
- בהסבר מותר עד 5 משפטים קצרים.
- אם רוצים להפסיק, צא ממצב לומדה.
- אם מופיע סימן לדחיפות, עצור מיד וחזור לסעיף 3.

## שיעור 1: שמירה על המשקה
הסבר: שומרים את המשקה ביד או מול העיניים. לוקחים משקה רק מהברמן
או ממי שסומכים עליו. אם הטעם או המראה מוזרים, לא שותים. אם מרגישים
רע, פונים מיד לצוות.
שאלה: השארת את הכוס והלכת לרגע. מה עושים?
תשובה: לא שותים ממנה ומזמינים חדשה.

## שיעור 2: מישהו עוקב או מציק
הסבר: לא יוצאים החוצה לבד. נשארים במקום מואר עם אנשים.
אומרים לצוות בבירור שצריך עזרה. בסכנה מתקשרים ל-100.
שאלה: נראה לך שמישהו עוקב אחריך. מה הצעד הראשון?
תשובה: להישאר בין אנשים ולפנות לצוות.

## שיעור 3: חבר שמרגיש רע
הסבר: בלבול, הקאות או קושי להישאר ער הם סימנים מסוכנים.
לא משאירים את החבר לבד ומתקשרים ל-101. אם הוא לא מגיב ונושם,
משכיבים אותו על הצד. לא נותנים לו "לישון את זה" בלי השגחה.
שאלה: חבר נרדם וקשה להעיר אותו. מה עושים?
תשובה: מתקשרים ל-101, קוראים לצוות ונשארים איתו.

## שיעור 4: הדרך הביתה
הסבר: מתכננים מראש איך חוזרים. לא נוהגים אחרי ששתו ולא נוסעים
עם נהג ששתה. משתפים מישהו קרוב במיקום. במונית בודקים את מספר הרכב.
שאלה: החבר שהסיע אתכם שתה. מה עושים?
תשובה: לא נוסעים איתו ומזמינים מונית או הסעה אחרת.

בסוף: סכם בשני משפטים ושאל אם יש עוד משהו.
`
;
   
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
          content:  "כתוב כותרת קצרה מאוד בעברית (עד 4 מילים, בלי מרכאות ובלי נקודה בסוף) שמתארת את נושא הפנייה.",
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
      .slice(-31, -1)     
       .map((m) => ({
        role: m.sender_id === "bot" ? "assistant" : "user",
        content: m.content,
      }));

    const res = await openai.chat.completions.create({
      model: MODEL,
      temperature: 0.5,
      max_tokens: 300,
      messages: [
        {
          role: "system",
          content:SYSTEM_PROMPT,        },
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
