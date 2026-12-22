import { useState, useEffect } from "react";
import "./HomePage.css";
import ChatScreen from "./screens/ChatScreen.jsx";
import HelpRequest from "./HelpRequest.jsx";
import LogIn from "./LogIn.jsx";
import { getCurrentUser, signOut } from "./services/authService.js";
function HomePage() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
const [isLoggedIn, setIsLoggedIn] = useState(() => !!getCurrentUser());
  const [userName, setUserName] = useState(() => getCurrentUser()?.name ?? "");
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [location, setLocation] = useState("Luna Bar");
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [currentUserId, setCurrentUserId] = useState("u2");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [activeRequest, setActiveRequest] = useState(null);
  const [isLoadingRequest, setIsLoadingRequest] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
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
  useEffect(() => {
    if (isChatOpen || isHelpOpen) return;

    const controller = new AbortController();

    async function loadActiveRequest() {
      setIsLoadingRequest(true);
      setRequestError("");

      try {
        const response = await fetch("http://localhost:8000/help-requests", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to load active request");
        }

        const requests = await response.json();

        if (!Array.isArray(requests)) {
          throw new Error("Invalid help requests response");
        }

        const request = requests
          .filter(
            (item) =>
              item.user_id === currentUserId &&
              (item.status === "open" || item.status === "assigned"),
          )
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];

        setActiveRequest(request ?? null);
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Error loading active request:", error);
        setRequestError(
          "Could not check your active request. Please refresh to try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingRequest(false);
        }
      }
    }

    loadActiveRequest();

    return () => controller.abort();
  }, [currentUserId, isChatOpen, isHelpOpen, retryCount]);
  async function handleRequestHelp() {
    if (isSubmitting || isLoadingRequest || activeRequest || requestError)
      return;

    setIsSubmitting(true);
    setRequestError("");

    try {
      const response = await fetch("http://localhost:8000/help-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: currentUserId }),
      });

      if (!response.ok) {
        throw new Error("Failed to create help request");
      }

      const newRequest = await response.json();
      setActiveRequest(newRequest);

      setIsChatOpen(true);
    } catch (error) {
      console.error("Error creating help request:", error);
      setRequestError("Could not check your active request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isChatOpen) {
    return (
      <ChatScreen
        currentUserId={currentUserId}
        onBack={() => {
          setCurrentUserId("u2");
          setIsChatOpen(false);
        }}
      />
    );
  }

  if (isHelpOpen) {
    return (
      <HelpRequest
        onBack={() => setIsHelpOpen(false)}
        onOpenChat={() => {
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
    <button
      className="login-button"
      onClick={() => setIsLoginOpen(true)}
    >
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

      <button className="requests-button" onClick={() => (isLoggedIn ? setIsHelpOpen(true) : setIsLoginOpen(true))}>
        Provide Help
      </button>

      <section className="help-card">
        <h1>Feeling uncomfortable?</h1>
        <p>
          Tap once. Staff or a trusted woman nearby will quietly come to you.
        </p>

        {isLoadingRequest ? (
          <p role="status">Checking your request...</p>
        ) : activeRequest ? (
          <div>
            <p role="status">
              {activeRequest.status === "assigned"
                ? "A Guardian has accepted your request."
                : "Waiting for a Guardian..."}
            </p>

            <button
              type="button"
              className="home-action-button"
              onClick={() => setIsChatOpen(true)}
            >
              Return to chat
            </button>
          </div>
        ) : (
          <div className="ring-outer">
            <div className="ring-inner">
              <button
                className="help-button"
                onClick={handleRequestHelp}
                disabled={isSubmitting || Boolean(requestError)}
              >
                {isSubmitting ? "Sending..." : "Request Help"}
              </button>
            </div>
          </div>
        )}
        {requestError && (
          <div>
            <p role="alert">{requestError}</p>

            <button
              type="button"
              className="home-action-button"
              onClick={() => setRetryCount((previous) => previous + 1)}
              disabled={isLoadingRequest || isSubmitting}
            >
              Try again
            </button>
          </div>
        )}

        <small>🔒 Only venue staff see your request</small>
      </section>

      <a className="emergency" href="tel:100">
        In an emergency, call 100
      </a>
    </main>
  );
}

export default HomePage;