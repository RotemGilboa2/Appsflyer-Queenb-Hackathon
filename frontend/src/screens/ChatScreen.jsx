import "./ChatScreen.css";
import { useRef, useState, useEffect } from "react";

function ChatScreen({ onBack }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const messageEndRef = useRef(null);
  function sendMessage(text) {
    if (text.trim() === "") return;
    const newMessage = {
      id: crypto.randomUUID(),
      content: text,
      type: "sent",
      sent_at: new Date().toLocaleTimeString("he-IL", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    };

    setMessages((prev) => [...prev, newMessage]);
    setMessage("");
    setTimeout(() => {
      const receivedMessage = {
        id: crypto.randomUUID(),
        content: "This is an automated demo reply.",
        type: "received",
        sent_at: new Date().toLocaleTimeString("he-IL", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
      };

      setMessages((prev) => [...prev, receivedMessage]);
    }, 1000);
  }

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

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
