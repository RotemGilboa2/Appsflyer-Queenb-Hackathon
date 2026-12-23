const WebSocket = require("ws");
const { db } = require("./firebase");
const { generateBotReply } = require("./bot");

const rooms = new Map();

function broadcastToChat(chatId, messageObj) {
  const roomClients = rooms.get(chatId);
  if (!roomClients) return;

  const payload = JSON.stringify({
    type: "new_message",
    ...messageObj,
  });

  for (const client of roomClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server });

  wss.on("connection", (ws) => {
    let currentChatId = null;

    ws.on("message", async (rawData) => {
      try {
        const data = JSON.parse(rawData.toString());

        if (data.type === "join_chat") {
          if (currentChatId) rooms.get(currentChatId)?.delete(ws);

          currentChatId = data.chat_id;
          if (!rooms.has(currentChatId)) {
            rooms.set(currentChatId, new Set());
          }
          rooms.get(currentChatId).add(ws);
        }

        if (data.type === "send_message") {
          if (
            !data.chat_id ||
            !data.sender_id ||
            typeof data.content !== "string" ||
            !data.content.trim()
          ) {
            return;
          }

          const messageData = {
            chat_id: data.chat_id,
            sender_id: data.sender_id,
            content: data.content.trim(),
            sent_at: new Date().toISOString(),
          };

          const docRef = await db.collection("messages").add(messageData);
          const savedMsg = { id: docRef.id, ...messageData };

          broadcastToChat(data.chat_id, savedMsg);

          if (data.sender_id !== "bot") {
            const reqSnap = await db
              .collection("help_requests")
              .where("chat_id", "==", data.chat_id)
              .where("status", "==", "new")
              .limit(1)
              .get();

            if (!reqSnap.empty) {
              const msgsSnap = await db
                .collection("messages")
                .where("chat_id", "==", data.chat_id)
                .get();

              const history = msgsSnap.docs
                .map((doc) => doc.data())
                .sort((a, b) =>
                  (a.sent_at || "").localeCompare(b.sent_at || ""),
                );

              const botText = await generateBotReply(
                messageData.content,
                history,
              );

              const isUrgent = botText.includes("[URGENT]");
              const offerLearning = botText.includes("[OFFER_LEARNING]");
              const cleanText = botText.replace(/\[(URGENT|OFFER_LEARNING)\]/g, "").trim();

              if (isUrgent) await reqSnap.docs[0].ref.update({ is_urgent: true });

              const botMessageData = {
                chat_id: data.chat_id,
                sender_id: "bot",
                is_ai: true,
                content: botText,
                sent_at: new Date().toISOString(),
              };

              const botDocRef = await db
                .collection("messages")
                .add(botMessageData);
              broadcastToChat(data.chat_id, {
                id: botDocRef.id,
                ...botMessageData,
              });
            }
          }
        }
      } catch (err) {
        console.error("Error handling WebSocket message:", err);
      }
    });

    ws.on("close", () => {
      if (currentChatId && rooms.has(currentChatId)) {
        rooms.get(currentChatId).delete(ws);
      }
    });
  });
}

setupWebSocket.broadcastToChat = broadcastToChat;
module.exports = setupWebSocket;
