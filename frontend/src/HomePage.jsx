import { useState, useEffect } from "react";
import "./HomePage.css";
import HelpRequest from "./HelpRequest.jsx";
import ChatScreen from "./Screens/ChatScreen.jsx";
import LearningChat from "./LearningChat.jsx";
import LogIn from "./LogIn.jsx";
import { getCurrentUser, signOut } from "./services/authService.js";
import { getActiveHelpRequest } from "./services/apiService.js";

function HomePage() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(() => !!getCurrentUser());
  const [userName, setUserName] = useState(() => getCurrentUser()?.name ?? "");
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isLearningOpen, setIsLearningOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [location, setLocation] = useState("Luna Bar");
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [currentUserId, setCurrentUserId] = useState("u2");

  const [activeRequest, setActiveRequest] = useState(null);
  const [isLoadingRequest, setIsLoadingRequest] = useState(true);
  const [requestError, setRequestError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [activeChatId, setActiveChatId] = useState(
    () => localStorage.getItem("activeChatId") || null,
  );
  const locations = [
    "Luna Bar",
    "Moon Club",
    "Sky Lounge",
    "Blue Bar",
    "Royal Club",
    "Luna Café",
    "Sunset Beach",
    "Star Lounge",
  ];

  const filteredLocations = locations.filter((place) =>
    place.toLowerCase().includes(search.trim().toLowerCase()),
  );

  function handleRequestHelp() {
    fetch("http://localhost:8000/help-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: "u2" }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.chat_id) {
          localStorage.setItem("activeChatId", data.chat_id);
          setActiveChatId(data.chat_id);
        }
        setCurrentUserId("u2");
        setIsChatOpen(true);
      })
      .catch((err) => console.error("Error creating help request:", err));
  }
  useEffect(() => {
    if (isChatOpen || isHelpOpen || isLoginOpen) return;

    let isActive = true;

    async function loadActiveRequest() {
      setIsLoadingRequest(true);
      setRequestError("");

      try {
        const data = await getActiveHelpRequest("u2");

        if (!isActive) return;

        if (data?.request === null) {
          setActiveRequest(null);
          localStorage.removeItem("activeChatId");
        } else if (
          data?.id &&
          data?.chat_id &&
          data.user_id === "u2" &&
          ["new", "in_progress"].includes(data.status)
        ) {
          setActiveRequest(data);
          setActiveChatId(data.chat_id);
        } else {
          throw new Error("Invalid request response");
        }
      } catch (err) {
        if (!isActive) return;

        console.error("Error loading request:", err);
        setRequestError("Could not load your request");
      } finally {
        if (isActive) {
          setIsLoadingRequest(false);
        }
      }
    }

    loadActiveRequest();

    return () => {
      isActive = false;
    };
  }, [isChatOpen, isHelpOpen, isLoginOpen, retryCount]);

  function handleContinueChat() {
    if (!activeRequest?.chat_id) return;

    setCurrentUserId("u2");
    setActiveChatId(activeRequest.chat_id);
    setIsChatOpen(true);
  }

  if (isChatOpen) {
    return (
      <ChatScreen
        currentUserId={currentUserId}
        chatId={activeChatId}
        onBack={() => setIsChatOpen(false)}
      />
    );
  }

  if (isHelpOpen) {
    return (
      <HelpRequest
        onBack={() => setIsHelpOpen(false)}
        onOpenChat={(chatId) => {
          setActiveChatId(chatId);
          setCurrentUserId("u1");
          setIsChatOpen(true);
        }}
      />
    );
  }
  if (isLoginOpen) {
    return (
      <LogIn
        onBack={() => setIsLoginOpen(false)}
        onLoginSuccess={(user) => {
          setUserName(user.name);
          setIsLoggedIn(true);
          setIsLoginOpen(false);
        }}
      />
    );
  }

  return (
    <main className="home">
      <header className="top">
        <div className="brand">
          <div className="logo">
            <span className="logo-icon">◎</span>
            Safe Night
          </div>
          <span className="tagline">Woman For Woman</span>
        </div>

        {isLoggedIn ? (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="welcome">Hi {userName}</span>
            <button
              className="login-button"
              onClick={() => {
                signOut();
                setIsLoggedIn(false);
                setUserName("");
              }}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <button className="login-button" onClick={() => setIsLoginOpen(true)}>
            Login
          </button>
        )}
      </header>

      <section className="location">
        <span className="pin">📍</span>

        <div className="place">
          <small>You're at</small>
          <strong>{location}</strong>
        </div>

        <button
          className="change-button"
          onClick={() => {
            setIsLocationOpen(!isLocationOpen);
            setSearch("");
          }}
        >
          {isLocationOpen ? "Close" : "Change"}
        </button>
      </section>

      {isLocationOpen && (
        <div className="location-search">
          <input
            type="search"
            placeholder="Search for a venue..."
            aria-label="Search for a venue"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />

          <div className="location-results">
            {filteredLocations.map((place) => (
              <button
                key={place}
                className="location-option"
                onClick={() => {
                  setLocation(place);
                  setIsLocationOpen(false);
                  setSearch("");
                }}
              >
                📍 {place}
              </button>
            ))}

            {filteredLocations.length === 0 && <p>No locations found</p>}
          </div>
        </div>
      )}

      <button
        className="requests-button"
        onClick={() =>
          isLoggedIn ? setIsHelpOpen(true) : setIsLoginOpen(true)
        }
      >
        Provide Help
      </button>

      {isLoadingRequest ? (
        <section className="help-card">
          <p>Checking your request...</p>
        </section>
      ) : requestError ? (
        <section className="help-card">
          <p>{requestError}</p>
          <button
            className="continue-chat-button"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Try again
          </button>
        </section>
      ) : activeRequest ? (
        <section className="help-card active-chat-card">
          <div className="active-chat-topic">
            <span>💬</span>
            <h2>{activeRequest.topic || "Help request"}</h2>
          </div>

          <p className={`active-chat-status ${activeRequest.status}`}>
            {activeRequest.status === "in_progress"
              ? "Guardian has joined"
              : "Waiting for a Guardian"}
          </p>

          <button className="continue-chat-button" onClick={handleContinueChat}>
            Continue
          </button>
        </section>
      ) : (
        <section className="help-card">
          <h1>Feeling uncomfortable?</h1>
          <p>
            Tap once. Staff or a trusted woman nearby will quietly come to you.
          </p>

          <div className="ring-outer">
            <div className="ring-inner">
              <button className="help-button" onClick={handleRequestHelp}>
                Request Help
              </button>
            </div>
          </div>

          <small>🔒 Only venue staff see your request</small>
        </section>
      )}
      <button
        type="button"
        className="learning-button"
        onClick={() => setIsLearningOpen(true)}
        aria-label="Open learning chat"
        title="Learning Chat"
      >
        🎓
      </button>
      <a className="emergency" href="tel:100">
        In an emergency, call 100
      </a>
      {isLearningOpen && (
        <LearningChat onClose={() => setIsLearningOpen(false)} />
      )}
    </main>
  );
}

export default HomePage;
