import "./ChatScreen.css";
import { useRef, useState, useEffect } from "react";
import {
  getMessages,
  WS_URL,
  getActiveHelpRequest,
  reopenHelpRequest,
  closeHelpRequest,
} from "../services/apiService.js";
function ChatScreen({
  onBack,
  currentUserId = "u2",
  chatId: CHAT_ID = "c101",
}) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const messageEndRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState("");
  const isGuardian = currentUserId === "u1";
  const [activeRequest, setActiveRequest] = useState(null);
  const [isUpdatingRequest, setIsUpdatingRequest] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState("");
  const [isChatDisabled, setIsChatDisabled] = useState(false);
  const canManageRequest =
    !isGuardian &&
    Boolean(activeRequest?.id) &&
    activeRequest.chat_id === CHAT_ID &&
    activeRequest.user_id === currentUserId;

  const isRequestClosed = activeRequest?.status === "closed";

  const quickReplies = isGuardian
    ? ["I'm on my way", "Where are you?", "You're not alone"]
    : ["By the main door", "Near the café", "Please come quickly"];

  const wsRef = useRef(null);
  useEffect(() => {
    if (isGuardian || !CHAT_ID || !currentUserId) {
      setActiveRequest(null);
      return;
    }

    let isActive = true;

    async function loadActiveRequest() {
      try {
        const data = await getActiveHelpRequest(currentUserId);

        if (!isActive) return;

        setActiveRequest(
          data?.chat_id === CHAT_ID && data?.user_id === currentUserId
            ? data
            : null,
        );
      } catch (err) {
        console.error("Error loading active request:", err);
        if (isActive) setActiveRequest(null);
      }
    }

    loadActiveRequest();

    return () => {
      isActive = false;
    };
  }, [currentUserId, CHAT_ID, isGuardian]);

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

  async function handleStillNeedHelp() {
    if (!canManageRequest || isUpdatingRequest) return;

    setIsUpdatingRequest(true);
    setRequestFeedback("");

    try {
      const updatedRequest = await reopenHelpRequest(activeRequest.id);

      if (
        updatedRequest?.id !== activeRequest.id ||
        updatedRequest.chat_id !== CHAT_ID ||
        updatedRequest.status !== "new" ||
        updatedRequest.guardian_id !== null
      ) {
        throw new Error("Request was not reopened");
      }

      setActiveRequest(updatedRequest);
      setRequestFeedback("Your request is open again.");
    } catch (err) {
      console.error("Error reopening request:", err);
      setRequestFeedback("Could not reopen your request. Please try again.");
    } finally {
      setIsUpdatingRequest(false);
    }
  }

  async function handleResolved() {
    if (!canManageRequest || isUpdatingRequest) return;

    setIsUpdatingRequest(true);
    setRequestFeedback("");

    try {
      const updatedRequest = await closeHelpRequest(activeRequest.id);

      if (
        updatedRequest?.id !== activeRequest.id ||
        updatedRequest.chat_id !== CHAT_ID ||
        updatedRequest.status !== "closed" ||
        updatedRequest.guardian_id !== null
      ) {
        throw new Error("Request was not closed");
      }

      setActiveRequest(updatedRequest);
      setRequestFeedback("Your request has been resolved.");
    } catch (err) {
      console.error("Error closing request:", err);
      setRequestFeedback("Could not close your request. Please try again.");
    } finally {
      setIsUpdatingRequest(false);
    }
  }

  function sendMessage(text) {
    if (isChatDisabled) return;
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
      }),
    );
    setMessage("");
  }

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    let isActive = true;
    let retryTimer;

    function toView(msg) {
      const isBot = msg.is_ai || msg.sender_id === "bot";
      return {
        id: msg.id,
        content: msg.content,
        type: isBot
          ? "bot"
          : msg.sender_id === currentUserId
            ? "sent"
            : "received",
        sent_at: formatTime(msg.sent_at),
      };
    }

    // Adds messages without showing the same id twice
    function merge(list) {
      setMessages((prev) => {
        const byId = new Map(prev.map((m) => [m.id, m]));
        list.forEach((m) => {
          if (!isGuardian && m.is_summary) return;
          byId.set(m.id, toView(m));
        });
        return [...byId.values()];
      });
    }

    async function loadHistory() {
      try {
        const role = isGuardian ? "guardian" : "user";
        console.log("📡 Loading history:", { CHAT_ID, currentUserId, role });
        const history = await getMessages(CHAT_ID, currentUserId, role);
        console.log("📥 History received:", history);
        if (!isActive) return;
        merge(history);
        setError("");
      } catch (err) {
        console.error("Error loading messages:", err);
        if (isActive) setError("Could not load messages");
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    function connect() {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: "join_chat", chat_id: CHAT_ID }));
        setIsConnected(true);
        loadHistory(); // also fills gaps after a reconnect
      };

      ws.onmessage = (event) => {
        if (!isActive) return;

        const data = JSON.parse(event.data);

        if (
          data.type === "request_status_changed" &&
          data.chat_id === CHAT_ID &&
          isGuardian &&
          data.previous_guardian_id === currentUserId &&
          ["new", "closed"].includes(data.status)
        ) {
          setIsChatDisabled(true);
          setMessage("");
          setIsConnected(false);
          setIsLoading(false);

          isActive = false;
          clearTimeout(retryTimer);
          ws.close();
          return;
        }

        if (data.type === "new_message") {
          if (!isGuardian && data.is_summary) return;
          merge([data]);
        }
      };

      ws.onerror = (err) => console.error("WebSocket error:", err);

      ws.onclose = () => {
        if (!isActive) return;
        setIsConnected(false);
        setIsLoading(false);
        retryTimer = setTimeout(connect, 2000);
      };
    }

    connect();

    return () => {
      isActive = false;
      clearTimeout(retryTimer);
      const currentWs = wsRef.current;
      if (currentWs?.readyState === WebSocket.OPEN) {
        currentWs.close();
      } else if (currentWs?.readyState === WebSocket.CONNECTING) {
        currentWs.onopen = () => currentWs.close();
      }
    };
  }, [currentUserId, CHAT_ID]);

  return (
    <div className="chat-container">
      <header className="chat-header">
        <button className="back-button" onClick={onBack}>
          ❮
        </button>
        <span className="chat-avatar">🌙</span>

        <div className="chat-title">
          <h1>Private Chat </h1>
          <small>{isGuardian ? "Guest" : "Lena Staff"}</small>
        </div>
      </header>
      {canManageRequest && messages.length > 2 && (
        <div className="chat-request-actions">
          <button
            type="button"
            className="still-need-help-button"
            onClick={handleStillNeedHelp}
            disabled={isUpdatingRequest}
          >
            Still Need Help
          </button>

          <button
            type="button"
            className="resolved-button"
            onClick={handleResolved}
            disabled={
              isUpdatingRequest ||
              !activeRequest ||
              activeRequest.status === "closed"
            }
          >
            I'm Safe Now
          </button>
        </div>
      )}

      <main className="chat-messages">
        {isChatDisabled && (
          <p className="chat-status" role="status">
            You are no longer assigned to this request.
          </p>
        )}

        {!isChatDisabled && !isConnected && !isLoading && (
          <p className="chat-status">Reconnecting...</p>
        )}
        {isLoading && <p className="chat-status">Loading messages...</p>}
        {error && <p className="chat-status">{error}</p>}
        {messages.map((msg) => (
          <div key={msg.id} className={`message ${msg.type}`}>
            {msg.type === "bot" && (
              <strong className="bot-name">🤖 Safe Night Bot</strong>
            )}
            {msg.content}
            <span className="message-time">{msg.sent_at}</span>
          </div>
        ))}
        <div ref={messageEndRef} />
      </main>
      <div className="quick-replies">
        {!isChatDisabled && (
          <div className="quick-replies">
            {quickReplies.map((text) => (
              <button
                key={text}
                className="quick-reply"
                onClick={() => sendMessage(text)}
                disabled={!isConnected || isLoading}
              >
                {text}
              </button>
            ))}
          </div>
        )}
      </div>

      <footer className="chat-input">
        <input
          type="text"
          placeholder={
            isChatDisabled ? "Messaging disabled" : "Write a message..."
          }
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              sendMessage(message);
            }
          }}
          disabled={
            isChatDisabled ||
            !isConnected ||
            isLoading ||
            (isRequestClosed && isGuardian)
          }
        />

        <button
          onClick={() => sendMessage(message)}
          disabled={isChatDisabled || !isConnected || isLoading}
        >
          Send
        </button>
      </footer>
    </div>
  );
}
export default ChatScreen;
