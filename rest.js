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
    status: "open",
    created_at: new Date().toISOString()
  };
  helpRequests.push(newRequest);
  res.status(201).json(newRequest);
});

router.get("/help-requests", (req, res) => {
  res.json(helpRequests);
});

router.patch("/help-requests/:id", (req, res) => {
  const requestId = req.params.id;
  const request = helpRequests.find((r) => r.id === requestId);

  if (!request) {
    return res.status(404).json({ error: "Help request not found" });
  }

  if (req.body?.status) {
    request.status = req.body.status;
  }
  if (req.body?.assigned_guardian_id !== undefined) {
    request.assigned_guardian_id = req.body.assigned_guardian_id;
  }

  res.json(request);
});


module.exports = router;