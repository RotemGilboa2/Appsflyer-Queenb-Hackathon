const users = [
  { id: "u1", name: "Avital", role: "guardian" },
  { id: "u2", name: "Rotem", role: "help_seeker" }
];

const chats = [
  { id: "c1", type: "general", created_by: "u1" },
  { id: "c101", type: "private", created_by: "u2" }
];

const messages = [
  {
    id: "m1",
    chat_id: "c101",
    sender_id: "u1",
    content: "היי! אני כאן, איך אפשר לעזור?",
    sent_at: "14:20"
  }
];

const helpRequests = [];

function addMessage(chatId, senderId, content) {
  const newMsg = {
    id: "m" + (messages.length + 1),
    chat_id: chatId,
    sender_id: senderId,
    content: content,
    sent_at: new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })
  };
  messages.push(newMsg);
  return newMsg;
}

function getMessagesByChat(chatId) {
  return messages.filter((msg) => msg.chat_id === chatId);
}

module.exports = {
  users,
  chats,
  messages,
  helpRequests,
  addMessage,
  getMessagesByChat
};