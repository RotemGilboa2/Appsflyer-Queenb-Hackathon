import { useState, useEffect } from "react";
import "./HelpRequest.css";

// User: { id, name, role }
const DEFAULT_USER = {
  id: "u1",
  name: "Avital",
  role: "guardian",
};

// Help Requests: { id, user_id, status, assigned_guardian_id, created_at }
const INITIAL_HELP_REQUESTS = [
  {
    id: "hr1",
    user_id: "u2",
    status: "open",
    assigned_guardian_id: null,
    created_at: "2026-12-17T17:09:00",
  },
  {
    id: "hr2",
    user_id: "u3",
    status: "assigned",
    assigned_guardian_id: "u1",
    created_at: "2026-12-17T17:07:00",
  },
];

function HelpRequest({ onBack, onOpenChat }) {
  const [helpRequests, setHelpRequests] = useState(INITIAL_HELP_REQUESTS);

    useEffect(() => {
    fetch("http://localhost:8000/help-requests")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setHelpRequests(data);
        }
      })
      .catch((err) => console.error("Error loading help requests:", err));
  }, []);


  const activeRequests = helpRequests
    .filter((req) => req.status === "open" || req.status === "assigned")
    .sort(
      (a, b) => (a.status === "open" ? 0 : 1) - (b.status === "open" ? 0 : 1),
    );

  const newCount = helpRequests.filter((req) => req.status === "open").length;
  const inProgressCount = helpRequests.filter(
    (req) => req.status === "assigned",
  ).length;

  function handleTakeRequest(requestId) {
    setHelpRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status: "assigned",
              assigned_guardian_id: DEFAULT_USER.id,
            }
          : req,
      ),
    );

    fetch(`http://localhost:8000/help-requests/${requestId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "assigned",
        assigned_guardian_id: DEFAULT_USER.id,
      }),
    }).catch((err) => console.error("Error updating help request:", err));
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
        {activeRequests.length === 0 ? (
          <p className="empty-state">No open help requests right now.</p>
        ) : (
          activeRequests.map((req) => {
            const isNew = req.status === "open";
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
                  Help request from {req.user_id}
                </p>

                <button
                  type="button"
                  className={`action-btn ${isNew ? "btn-new" : "btn-progress"}`}
                  onClick={() => {
                    if (isNew) {
                      handleTakeRequest(req.id);
                    }
                    onOpenChat();
                  }}

                >
                  {isNew ? "Reply privately" : "Open chat"}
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
