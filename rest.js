const express = require("express");
const router = express.Router();
const { chats, helpRequests, getMessagesByChat } = require("./data");

router.get("/chats", (req, res) => {
  res.json(chats);
});

router.get("/chats/:id/messages", (req, res) => {
  const chatId = req.params.id;
  const chatMessages = getMessagesByChat(chatId);
  res.json(chatMessages);
});

router.post("/help-requests", (req, res) => {
  const user_id = req.body?.user_id;
  if (!user_id) {
    return res.status(400).json({ error: "user_id is required" });
  }
  const newRequest = {
    id: "hr" + (helpRequests.length + 1),
    user_id,
    status: "open"
  };
  helpRequests.push(newRequest);
  res.status(201).json(newRequest);
});

module.exports = router;