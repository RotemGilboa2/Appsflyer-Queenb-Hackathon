const WebSocket = require("ws");
const { addMessage } = require("./data");

function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server });
  const rooms = new Map();

  wss.on("connection", (ws) => {
    console.log("New client connected");
    let currentChatId = null;

    ws.on("message", (rawData) => {
      try {
        const data = JSON.parse(rawData.toString());

        if (data.type === "join_chat") {
          if (currentChatId) rooms.get(currentChatId)?.delete(ws);

          currentChatId = data.chat_id;
          if (!rooms.has(currentChatId)) {
            rooms.set(currentChatId, new Set());
          }
          rooms.get(currentChatId).add(ws);
          console.log(`Client joined chat: ${currentChatId}`);
        }

        if (data.type === "send_message") {
          if (!data.chat_id || !data.sender_id ||
              typeof data.content !== "string" || !data.content.trim()) {
            return;
          }

          const savedMsg = addMessage(data.chat_id, data.sender_id, data.content);
          const payload = JSON.stringify({
            type: "new_message",
            ...savedMsg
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
        console.error("Invalid message format:", err);
      }
    });

    ws.on("close", () => {
      if (currentChatId && rooms.has(currentChatId)) {
        rooms.get(currentChatId).delete(ws);
      }
      console.log("Client disconnected");
    });
  });
}

module.exports = setupWebSocket;