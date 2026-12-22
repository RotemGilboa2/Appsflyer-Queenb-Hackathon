const WebSocket = require("ws");
const { db } = require("./firebase");

function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server });
  const rooms = new Map();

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

          const payload = JSON.stringify({
            type: "new_message",
            ...savedMsg,
          });

          const roomClients = rooms.get(data.chat_id);
          if (roomClients) {
            for (const client of roomClients) {
              if (client.readyState === WebSocket.OPEN) {
                client.send(payload);
              }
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

module.exports = setupWebSocket;
