import { useState } from "react";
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
    if (activeChatId) {
      setCurrentUserId("u2");
      setIsChatOpen(true);
      return;
    }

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

      <a className="emergency" href="tel:100">
        In an emergency, call 100
      </a>
    </main>
  );
}

export default HomePage;
