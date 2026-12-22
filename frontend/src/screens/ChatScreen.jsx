import "./ChatScreen.css";
import { useRef, useState, useEffect } from "react";

const CHAT_ID = "c101";


function ChatScreen({ onBack, currentUserId = "u2" }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const messageEndRef = useRef(null);

  const wsRef = useRef(null);

  function formatTime(isoOrDate) {
  if (!isoOrDate) return "";
  const date = new Date(isoOrDate);
  if (isNaN(date.getTime())) return isoOrDate;
  return date.toLocaleTimeString("he-IL", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}


    function sendMessage(text) {
    if (text.trim() === "") return;
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.error("WebSocket is not connected yet");
      return;
    }

    wsRef.current.send(
      JSON.stringify({
        type: "send_message",
        chat_id: CHAT_ID,
        sender_id: currentUserId,
        content: text,
      })
    );
    setMessage("");
  }

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

    useEffect(() => {
    fetch(`http://localhost:8000/chats/${CHAT_ID}/messages`)
      .then((res) => res.json())
      .then((data) => {
        const formatted = data.map((msg) => ({
          id: msg.id || crypto.randomUUID(),
          content: msg.content || msg.text,
          type: msg.sender_id === currentUserId ? "sent" : "received",
          sent_at: formatTime(msg.sent_at),
        }));
        setMessages(formatted);
      })
      .catch((err) => console.error("Error loading messages:", err));
  }, [currentUserId]);

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8000");
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "join_chat", chat_id: CHAT_ID }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const newMsg = {
        id: data.id || crypto.randomUUID(),
        content: data.content || data.text,
        type: data.sender_id === currentUserId ? "sent" : "received",
        sent_at: formatTime(data.sent_at),
      };
      setMessages((prev) => [...prev, newMsg]);
    };

    ws.onerror = (err) => console.error("WebSocket error:", err);

    return () => {
      ws.close();
    };
  }, [currentUserId]);


  return (
    <div className="chat-container">
      <header className="chat-header">
        <button className="back-button" onClick={onBack}>
          ❮
        </button>
        <span className="chat-avatar">🌙</span>

        <div className="chat-title">
          <h1>Private Chat </h1>
          <small>Lena Staff</small>
        </div>
      </header>

      <main className="chat-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`message ${msg.type}`}>
            {msg.content}
            <span className="message-time">{msg.sent_at}</span>
          </div>
        ))}
        <div ref={messageEndRef} />
      </main>
      <div className="quick-replies">
        <button
          className="quick-reply"
          onClick={() => sendMessage("By the main door")}
        >
          By the main door
        </button>
        <button
          className="quick-reply"
          onClick={() => sendMessage("Near the café")}
        >
          Near the café
        </button>
        <button
          className="quick-reply"
          onClick={() => sendMessage("Please come quickly")}
        >
          Please come quickly
        </button>
      </div>

      <footer className="chat-input">
        <input
          type="text"
          placeholder="Write a message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              sendMessage(message);
            }
          }}
        />

        <button onClick={() => sendMessage(message)}>Send</button>
      </footer>
    </div>
  );
}
export default ChatScreen;
