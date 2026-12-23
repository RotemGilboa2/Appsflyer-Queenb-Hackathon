const express = require("express");
const router = express.Router();
const { db } = require("./firebase");
const {
  generateTopicTitle,
  summarizeConversation,
  generateLearningReply,
} = require("./bot");
const { broadcastToChat } = require("./ws");

router.get("/chats", async (req, res) => {
  try {
    const snapshot = await db.collection("chats").get();
    const chats = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    res.json(chats);
  } catch (err) {
    console.error("GET /chats error:", err);
    res.status(500).json({ error: "Failed to fetch chats" });
  }
});

router.get("/chats/:id/messages", async (req, res) => {
  try {
    const chatId = req.params.id;

    const { user_id, userId, role, isGuardian: isGuardianParam } = req.query;
    const effectiveUserId = user_id || userId;

    const chatDoc = await db.collection("chats").doc(chatId).get();
    if (!chatDoc.exists) {
      return res.json([]);
    }
    const chatData = chatDoc.data();

    const isGuardian =
      isGuardianParam === "true" ||
      role === "guardian" ||
      (effectiveUserId &&
        chatData.guardian_id &&
        effectiveUserId === chatData.guardian_id) ||
      effectiveUserId === "u1";

    const snapshot = await db
      .collection("messages")
      .where("chat_id", "==", chatId)
      .get();

    let chatMessages = snapshot.docs
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))
      .sort((a, b) => (a.sent_at || "").localeCompare(b.sent_at || ""));

    if (isGuardian) {
      if (!chatData.guardian_joined_at) {
        return res.json([]);
      }
      chatMessages = chatMessages.filter(
        (m) => (m.sent_at || "") >= chatData.guardian_joined_at,
      );
    } else {
      chatMessages = chatMessages.filter((m) => !m.is_summary);
    }

    res.json(chatMessages);
  } catch (err) {
    console.error("GET /chats/:id/messages error:", err);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

router.get("/help-requests/active", async (req, res) => {
  try {
    const user_id = req.query.user_id;
    if (!user_id) {
      return res.status(400).json({ error: "user_id is required" });
    }

    const snapshot = await db
      .collection("help_requests")
      .where("user_id", "==", user_id)
      .where("status", "in", ["new", "in_progress"])
      .limit(1)
      .get();

    if (snapshot.empty) {
      return res.json({ request: null });
    }

    const doc = snapshot.docs[0];
    res.json({ id: doc.id, ...doc.data() });
  } catch (err) {
    console.error("GET /help-requests/active error:", err);
    res.status(500).json({ error: "Failed to fetch active help request" });
  }
});

router.post("/help-requests", async (req, res) => {
  try {
    console.log("🔥 POST /help-requests CALLED:", req.body);
    const { user_id, topic = "" } = req.body || {};
    if (!user_id) {
      return res.status(400).json({ error: "user_id is required" });
    }

    const existingSnap = await db
      .collection("help_requests")
      .where("user_id", "==", user_id)
      .where("status", "in", ["new", "in_progress"])
      .limit(1)
      .get();

    if (!existingSnap.empty) {
      const existingDoc = existingSnap.docs[0];
      console.log("♻️ Returning existing request:", existingDoc.id);
      return res
        .status(200)
        .json({ id: existingDoc.id, ...existingDoc.data() });
    }

    const now = new Date().toISOString();

    const chatRef = await db.collection("chats").add({
      requester_id: user_id,
      guardian_id: null,
      created_at: now,
    });

    await db.collection("messages").add({
      chat_id: chatRef.id,
      sender_id: "bot",
      is_ai: true,
      content:
        "היי, אני כאן איתך. מלווה אנושית בדרך להצטרף לצ'אט. בינתיים, את יכולה לכתוב לי איפה את נמצאת או מה קורה?",
      sent_at: now,
    });
    console.log("🤖 Welcome bot message created for chat:", chatRef.id);

    const newRequestData = {
      user_id,
      chat_id: chatRef.id,
      status: "new",
      topic:
        topic.trim() ||
        (await generateTopicTitle(req.body?.first_message || "")),
      guardian_id: null,
      created_at: now,
    };

    const reqRef = await db.collection("help_requests").add(newRequestData);
    res.status(201).json({ id: reqRef.id, ...newRequestData });
  } catch (err) {
    console.error("POST /help-requests error:", err);
    res.status(500).json({ error: "Failed to create help request" });
  }
});

router.get("/help-requests", async (req, res) => {
  try {
    const snapshot = await db
      .collection("help_requests")
      .orderBy("created_at", "desc")
      .get();

    const requests = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    res.json(requests);
  } catch (err) {
    console.error("GET /help-requests error:", err);
    res.status(500).json({ error: "Failed to fetch help requests" });
  }
});

router.patch("/help-requests/:id", async (req, res) => {
  try {
    const requestId = req.params.id;
    const reqRef = db.collection("help_requests").doc(requestId);
    const doc = await reqRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: "Help request not found" });
    }

    const updates = {};
    if (req.body?.status) updates.status = req.body.status;
    if (req.body?.guardian_id !== undefined) {
      updates.guardian_id = req.body.guardian_id;
    }

    await reqRef.update(updates);
    const updatedDoc = await reqRef.get();
    const prevStatus = doc.data().status;
    const nextStatus = updatedDoc.data().status;

    if (prevStatus === "new" && nextStatus === "in_progress") {
      const chatId = updatedDoc.data().chat_id;
      const joinedAt = new Date().toISOString();

      if (chatId) {
        const chatUpdate = { guardian_joined_at: joinedAt };
        if (updates.guardian_id) {
          chatUpdate.guardian_id = updates.guardian_id;
        }
        await db.collection("chats").doc(chatId).update(chatUpdate);
      }

      const msgsSnap = await db
        .collection("messages")
        .where("chat_id", "==", chatId)
        .get();

      const history = msgsSnap.docs
        .map((m) => m.data())
        .sort((a, b) => (a.sent_at || "").localeCompare(b.sent_at || ""));

      const summaryText = await summarizeConversation(history);

      const summaryMsgData = {
        chat_id: chatId,
        sender_id: "bot",
        is_ai: true,
        is_summary: true,
        content: summaryText,
        sent_at: joinedAt,
      };

      const summaryDocRef = await db.collection("messages").add(summaryMsgData);
      broadcastToChat(chatId, { id: summaryDocRef.id, ...summaryMsgData });
    }
    if (prevStatus !== nextStatus && ["new", "closed"].includes(nextStatus)) {
      const chatId = updatedDoc.data().chat_id;

      if (chatId) {
        broadcastToChat(chatId, {
          type: "request_status_changed",
          request_id: requestId,
          chat_id: chatId,
          status: nextStatus,
          previous_guardian_id: doc.data().guardian_id ?? null,
        });
      }
    }
    res.json({ id: updatedDoc.id, ...updatedDoc.data() });
  } catch (err) {
    console.error("PATCH /help-requests/:id error:", err);
    res.status(500).json({ error: "Failed to update help request" });
  }
});

router.post("/learning-chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body || {};

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 2000 ||
      !Array.isArray(history)
    ) {
      return res.status(400).json({
        error: "Invalid message or history",
      });
    }

    const cleanHistory = history
      .filter(
        (m) =>
          m &&
          typeof m.content === "string" &&
          ["bot", "user"].includes(m.sender_id),
      )
      .slice(-20)
      .map((m) => ({
        sender_id: m.sender_id,
        content: m.content.slice(0, 2000),
      }));

    const reply = await generateLearningReply(message.trim(), cleanHistory);

    res.json({ reply });
  } catch (err) {
    console.error("Learning chat error:", err.message);
    res.status(503).json({
      error: "Learning bot unavailable",
    });
  }
});

module.exports = router;
