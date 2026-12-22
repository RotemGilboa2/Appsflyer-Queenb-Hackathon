import { useState, useEffect } from "react";
import "./HelpRequest.css";
import { getCurrentUser } from "./services/authService.js";
import { getHelpRequests, takeHelpRequest } from "./services/apiService.js";

function HelpRequest({ onBack, onOpenChat }) {
  const user = getCurrentUser();
  const isGuardian = user?.role === "guardian";
  const [helpRequests, setHelpRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [takingId, setTakingId] = useState(null);

  // Load now, then refresh every 5 seconds
  useEffect(() => {
    if (!isGuardian) return;
    let isActive = true;

    async function load() {
      try {
        const data = await getHelpRequests();
        if (!isActive) return;
        setHelpRequests(data);
        setError("");
      } catch (err) {
        console.error("Error loading help requests:", err);
        if (isActive)
          setError("Could not load requests. Is the server running?");
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    load();
    const timer = setInterval(load, 5000);
    return () => {
      isActive = false;
      clearInterval(timer);
    };
  }, [isGuardian]);

  const activeRequests = helpRequests
    .filter((req) => req.status === "new" || req.status === "in_progress")
    .sort(
      (a, b) => (a.status === "new" ? 0 : 1) - (b.status === "new" ? 0 : 1),
    );

  const newCount = helpRequests.filter((req) => req.status === "new").length;
  const inProgressCount = helpRequests.filter(
    (req) => req.status === "in_progress",
  ).length;

  async function handleTakeRequest(req) {
    setTakingId(req.id);
    try {
      await takeHelpRequest(req.id, user.id);
      onOpenChat(req.chat_id || req.id);
    } catch (err) {
      console.error("Error taking help request:", err);
      setError("Could not take this request. Please try again.");
      setTakingId(null);
    }
  }

  if (!isGuardian) {
    return (
      <div className="login-required">
        <h2>Guardians only</h2>
        <p>Please sign in to see help requests.</p>
        <button onClick={onBack}>Back</button>
      </div>
    );
  }

  return (
    <main className="help-requests-page">
      <header className="top">
        <button
          className="requests-back-button"
          onClick={onBack}
          aria-label="Back to home"
        >
          ❮
        </button>
        <div className="logo">
          <span className="logo-icon">◎</span>
          Safe Night
        </div>
        <span className="venue-pill">
          <span className="venue-dot" />
          Luna Bar
        </span>
      </header>

      <section className="page-header">
        <h1>Help requests</h1>
        <p className="summary">
          {newCount} new · {inProgressCount} in progress
        </p>
      </section>

      <section className="requests-list">
        {error && <p className="empty-state">{error}</p>}
        {isLoading ? (
          <p className="empty-state">Loading requests...</p>
        ) : activeRequests.length === 0 ? (
          <p className="empty-state">No open help requests right now.</p>
        ) : (
          activeRequests.map((req) => {
            const isNew = req.status === "new";
            const displayTime = req.created_at
              ? new Date(req.created_at).toLocaleTimeString("he-IL", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                })
              : "";

            return (
              <article
                key={req.id}
                className={`request-card ${isNew ? "card-new" : "card-progress"}`}
              >
                <div className="card-top">
                  <span
                    className={`status-badge ${isNew ? "badge-new" : "badge-progress"}`}
                  >
                    {isNew && <span className="status-dot" />}
                    {isNew ? "New" : "In progress"}
                  </span>

                  <span className="timestamp">{displayTime}</span>
                </div>

                <p className="request-message">
                  {req.topic || `Help request from ${req.user_id}`}
                </p>

                <button
                  type="button"
                  className={`action-btn ${isNew ? "btn-new" : "btn-progress"}`}
                  disabled={takingId !== null}
                  onClick={() =>
                    isNew ? handleTakeRequest(req) : onOpenChat(req.chat_id || req.id)
                  }
                >
                  {takingId === req.id
                    ? "Opening..."
                    : isNew
                      ? "Reply privately"
                      : "Open chat"}
                </button>
              </article>
            );
          })
        )}
      </section>

      <small className="footer-note">
        Requests are visible only to staff on shift.
      </small>
    </main>
  );
}

export default HelpRequest;
