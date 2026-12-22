function generateTopicTitle(firstMessage = "") {
  const text = firstMessage.trim().toLowerCase();

  if (text.includes("עוקב") || text.includes("אחרי")) {
    return "מישהו עוקב אחריי";
  }
  if (text.includes("לא בטוחה") || text.includes("מפחיד") || text.includes("בדרך")) {
    return "תחושת חוסר ביטחון בדרך";
  }
  if (text.includes("לדבר") || text.includes("מלווה") || text.includes("אוזן")) {
    return "צריכה מישהו לדבר איתו";
  }
  if (text.includes("רכב") || text.includes("מונית") || text.includes("טרמפ")) {
    return "אי-נוחות בנסיעה / רכב";
  }

  // אם לא התאים למילת מפתח - חותכים את ההודעה הראשונה לכותרת קצרה
  if (firstMessage.trim().length > 0) {
    return firstMessage.trim().slice(0, 35);
  }
  return "פנייה חדשה לעזרה";
}

async function generateBotReply(messages = []) {
  const lastMsg = [...messages].reverse().find((m) => m.sender_id !== "bot");
  const text = (lastMsg?.text || lastMsg?.content || "").toLowerCase();

  if (text.includes("עוקב")) {
    return "אני איתך. נסי להמשיך ללכת לכיוון מקום מואר עם אנשים, כמו חנות פתוחה או תחנת דלק. שומרת כבר תצטרף אלינו — איפה את נמצאת כרגע?";
  }
  if (text.includes("לא בטוחה") || text.includes("מפחיד")) {
    return "את לא לבד, אני כאן איתך עד ששומרת תתחבר. קחי נשימה — האם את קרובה למקום ציבורי או יכולה לעבור לרחוב ראשי יותר?";
  }
  if (text.includes("לדבר")) {
    return "אני כאן להקשיב ולהישאר איתך על הקו. פנייתך פתוחה ושומרת בדרך להצטרף — ספרי לי קצת איפה את נמצאת ולאן את בדרך.";
  }

  return "קיבלתי את ההודעה שלך, אני איתך עד ששומרת אמיתית תצטרף לשיחה. תוכלי לספר לי בכמה מילים מה המיקום שלך ומה קורה מסביבך?";
}

async function summarizeConversation(messages = []) {
  const userMessages = messages
    .filter((m) => m.sender_id !== "bot" && !m.is_ai)
    .map((m) => (m.text || m.content || "").trim())
    .filter(Boolean);

  if (userMessages.length === 0) {
    return "סיכום אוטומטי: המשתמשת פתחה פנייה חדשה וממתינה לליווי. טרם נשלחו פרטים נוספים.";
  }

  const first = userMessages[0];
  const latest = userMessages[userMessages.length - 1];

  if (userMessages.length === 1) {
    return `סיכום אוטומטי למשמרת: המשתמשת פתחה פנייה בנושא "${first}". ממתינה להמשך השיחה איתך.`;
  }

  return `סיכום אוטומטי למשמרת: המשתמשת התחילה בפנייה "${first}". העדכון האחרון ממנה הוא: "${latest}". סה״כ נשלחו ${userMessages.length} הודעות לפני ההצטרפות שלך.`;
}

module.exports = {
  generateTopicTitle,
  generateBotReply,
  summarizeConversation,
};
