import { useState, useEffect, useRef } from "react";
import { sendLearningMessage } from "./services/apiService.js";
import "./LearningChat.css";

function LearningChat({ onClose }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      sender_id: "bot",
      content:
        "Welcome! Let's learn how to stay safe during a night out. What would you like to explore?",
    },
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const messageEndRef = useRef(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [messages, isLoading]);

  async function sendMessage() {
    const content = message.trim();

    if (!content || sendingRef.current) return;

    sendingRef.current = true;
    setIsLoading(true);
    setError("");

    const userMessage = {
      id: crypto.randomUUID(),
      sender_id: "user",
      content,
    };

    setMessages((prev) => [...prev, userMessage]);
    setMessage("");

    try {
      const data = await sendLearningMessage(content, messages);

      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("Empty response");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender_id: "bot",
          content: data.reply,
        },
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== userMessage.id));
      setMessage(content);
      setError("Could not get a response. Please try again.");
    } finally {
      setIsLoading(false);
      sendingRef.current = false;
    }
  }

  return (
    <div className="learning-chat">
      <header className="learning-header">
        <span>🎓 Learning Chat</span>

        <button onClick={onClose} aria-label="Close chat">
          ✕
        </button>
      </header>

      <main className="learning-messages">
        {messages.map((msg) => (
          <div
            key={msg.id}
            dir="auto"
            className={
              msg.sender_id === "bot"
                ? "learning-bot-message"
                : "learning-user-message"
            }
          >
            {msg.content}
          </div>
        ))}

        {isLoading && <p>Bot is typing...</p>}
        {error && <p role="alert">{error}</p>}

        <div ref={messageEndRef} />
      </main>

      <footer className="learning-input">
        <input
          type="text"
          placeholder="Ask a question..."
          value={message}
          maxLength={2000}
          disabled={isLoading}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") sendMessage();
          }}
        />

        <button onClick={sendMessage} disabled={isLoading || !message.trim()}>
          Send
        </button>
      </footer>
    </div>
  );
}

export default LearningChat;
