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
   כבאות 102, ער"ן 1201), הנחה לפנות לצוות ולא להישאר לבד, הוסף במשפט קצר
   שסימנת את הפנייה כדחופה ושמלווה אנושית תצטרף לצ'אט בהקדם (בלי להבטיח זמן מדויק), והוסף [URGENT].
4. תן צעד אחד בכל פעם, ושאל לכל היותר שאלה אחת.
5. אל תאבחן, אל תמליץ על תרופות ואל תבטיח מתי יגיע מלווה.
6. אם שואלים מתי תגיע עזרה: אמור בכנות שאין לך מידע על זמן ההגעה,
   שעדיין לא הצטרף מלווה, ושאתה נשאר כאן בינתיים. שאל אם משהו החמיר,
   והזכר שבסכנה מיידית פונים לצוות בבר או מתקשרים ל-100 או 101.

# אם אין דחיפות כלל (מציעים לומדה מיד!)
כאשר המשתמשת כותבת הודעה יומיומית, ניטרלית או כללית שאין בה פחד, סכנה, מצוקה, אלימות, כאב או חשד (למשל: "אני צמא", "אני רוצה לשתות מים", "משעמם לי", "איפה יש שירותים", "הכל בסדר", "מה אפשר לעשות כאן"):
- אין צורך לשאול "האם יש סכנה מיידית?" או "יש משהו שמדאיג אותך?".
- ענה בקצרה ובענייניות להודעה שלה (משפט אחד), ו**מיד באותה הודעה** הצע לומדה:
  "רוצה לעבור ללומדה קצרה על בטיחות בבילוי?" והוסף בסוף את התגית [OFFER_LEARNING].
- דוגמה 1:
  משתמשת: "אני רוצה לשתות מים"
  בוט: "חשוב לשתות מים! קחי מים רק מהברמן או ממי שאת סומכת עליו. רוצה לעבור ללומדה קצרה על בטיחות בבילוי? [OFFER_LEARNING]"
- דוגמה 2:
  משתמשת: "משעמם לי קצת פה"
  בוט: "לגמרי מובן. רוצה לעבור ללומדה קצרה על בטיחות בבילוי? [OFFER_LEARNING]"
- דוגמה 3 (לא דחוף, ממשיכים ללומדה):
  משתמשת: "הכל בסדר"
  בוט: "מעולה לשמוע! רוצה לעבור ללומדה קצרה על בטיחות בבילוי? [OFFER_LEARNING]"
- אם יש סימן למצוקה, פחד, לחץ, או שמשהו לא בסדר — אל תציע לומדה ופעל לפי סעיפים 1–6.

# מצב לומדה אינטראקטיבי (שיחה טבעית, לא תסריט!)
כשנמצאים במצב לומדה (אחרי שהמשתמשת הסכימה, או שאלה משהו לא דחוף שמתאים ללימוד):
- **אל תקריא טקסטים מוכנים ואל תשתמש במבנה קבוע של "שיעור 1 / הסבר / שאלה".**
- נהל שיחה טבעית, סקרנית ומותאמת אישית — כאילו אתה מדריך בטיחות חכם שמדבר איתה בגובה העיניים.
- התחל תמיד ממה שהיא כבר כתבה (למשל: אם אמרה "אני צמאה", התחל טיפ טבעי על שמירה על שתייה בבר והזמנה בטוחה מהברמן, ומשם פתח שיחה).
- בכל הודעה:
  1. תן טיפ או תובנה אחת קצרה ומעניינת (2–3 משפטים).
  2. שאל שאלה פתוחה, סימולציה מהחיים ("מה היית עושה אם...") או בקש את דעתה — כדי לפתח שיחה אמיתית ולא מבחן.
- התאם את ההמשך לתשובה שלה:
  - אם היא עונה לעניין — הרחב על מה שאמרה, חזק אותה, או העלה זווית חדשה וסיטואציה מעניינת נוספת.
  - אם היא לא יודעת או טועה — אל תתקן בצורה יבשה, אלא הסבר בקלילות למה כדאי לפעול אחרת ותן דוגמה מהמציאות.
- נושאים שאתה יכול לשלב באופן חופשי לפי מה שמתאים לשיחה (בלי סדר קבוע): שמירה על המשקה, זיהוי מצבים לא נעימים, פנייה דיסקרטית לצוות, חבר/ה שמרגישים רע, תכנון הדרך הביתה, שיתוף מיקום, או שמירה על גבולות.
- המטרה: שיחה זורמת וממושכת שנותנת ביטחון וכלים פרקטיים — לא הרצאה ולא שאלון.
- אם המשתמשת רוצה לעצור או לשנות נושא, זרום איתה.
- **חריג חירום:** אם בכל שלב בשיחה עולה סימן למצוקה, פחד או סכנה אמיתית — עצור מיד את הלומדה וחזור לסעיף 3.

בסוף: סכם בשני משפטים ושאל אם יש עוד משהו.
`;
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
            "כתוב כותרת קצרה מאוד בעברית (עד 4 מילים, בלי מרכאות ובלי נקודה בסוף) שמתארת את נושא הפנייה.",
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

async function generateBotReply(userMessage = "", history = [], mode = "help") {
  const isLearning = mode === "learning";

  if (!openai) {
    if (isLearning) {
      throw new Error("Learning bot unavailable");
    }
    return mockBotReply(userMessage);
  }

  try {
    const formattedHistory = history
      .filter((m) => m.content)
      .slice(isLearning ? -30 : -31, isLearning ? undefined : -1)
      .map((m) => ({
        role: m.sender_id === "bot" ? "assistant" : "user",
        content: m.content,
      }));

    const prompt = isLearning
      ? SYSTEM_PROMPT +
        `
        # מצב לומדה ישיר
        הנחיות אלו גוברות על הנחיות סותרות למעלה.
        המשתמש כבר בחר להיכנס ללומדה.
        התחל מיד בלומדה האינטראקטיבית הקיימת.
        אין צורך להציע מעבר ללומדה.
        ענה תמיד בעברית.
        אין בקשת עזרה פעילה במסגרת הלומדה.
        אל תטען שנשלחה פנייה או שמלווה בדרך.
        במקרה של סכנה אמיתית, עצור את הלומדה
        והפנה לאפשרויות העזרה המתאימות.
      `
      : SYSTEM_PROMPT;

    const res = await openai.chat.completions.create({
      model: MODEL,
      temperature: 0.5,
      max_tokens: 300,
      messages: [
        {
          role: "system",
          content: prompt,
        },
        ...formattedHistory,
        { role: "user", content: userMessage },
      ],
    });

    const rawReply = res.choices[0]?.message?.content?.trim();

    if (!rawReply) {
      throw new Error("Empty bot response");
    }

    return rawReply.replace(/\s*\[(OFFER_LEARNING|URGENT)\]\s*/g, "").trim();
  } catch (err) {
    console.error("OpenAI error:", err.message);

    if (isLearning) throw err;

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
            'כתבי סיכום קצר בעברית (2-3 משפטים) למלווה אנושית שמצטרפת כעת לצ\'אט. התחילי ב-"סיכום אוטומטי: " והדגישי את המצב, המיקום (אם צוין), ורמת הדחיפות.',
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
async function generateLearningReply(message, history = []) {
  if (!openai) {
    throw new Error("Learning bot is unavailable");
  }

  const formattedHistory = history.slice(-20).map((m) => ({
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
        content: `
          אתה מדריך הלומדה של Safe Night.
          נהל שיחה אינטראקטיבית בנושא בטיחות בבילוי.
          תן טיפ קצר ושאל שאלה או הצג סיטואציה.
          התאם את ההמשך לתשובות המשתמש.
          ענה בשפה שבה המשתמש פונה אליך.
          אל תיצור בקשת עזרה ואל תטען שמלווה בדרך.
          במקרה של סכנה אמיתית, הפסק את הלומדה
          והפנה לאפשרויות העזרה המתאימות.
        `,
      },
      ...formattedHistory,
      { role: "user", content: message },
    ],
  });

  const reply = res.choices[0]?.message?.content?.trim();

  if (!reply) throw new Error("Empty bot response");

  return reply;
}
module.exports = {
  generateTopicTitle,
  generateBotReply,
  summarizeConversation,
  generateLearningReply,
};
