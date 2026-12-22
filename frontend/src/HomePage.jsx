import { useState } from "react";
import "./HomePage.css";
import ChatScreen from "./screens/ChatScreen.jsx";
import HelpRequest from "./HelpRequest.jsx";
function HomePage() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [location, setLocation] = useState("Luna Bar");
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [currentUserId, setCurrentUserId] = useState("u2");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requestError, setRequestError] = useState("");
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

  async function handleRequestHelp() {
    if (isSubmitting) return;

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
      console.log("Help request created:", newRequest);

      setIsChatOpen(true);
    } catch (error) {
      console.error("Error creating help request:", error);
      setRequestError("Could not send your request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isChatOpen) {
    return (
      <ChatScreen
        currentUserId={currentUserId}
        onBack={() => setIsChatOpen(false)}
      />
    );
  }

  if (isHelpOpen) {
    return (
      <HelpRequest
        onBack={() => setIsHelpOpen(false)}
        onOpenChat={() => {
          setCurrentUserId("u1");
          setIsHelpOpen(false);
          setIsChatOpen(true);
        }}
      />
    );
  }

  return (
    <main className="home">
      <header className="top">
        <div className="logo">
          <span className="logo-icon">◎</span>
          Safe Night
        </div>
        <span className="tagline">Woman For Woman</span>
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

      <button className="requests-button" onClick={() => setIsHelpOpen(true)}>
        Provide Help
      </button>

      <section className="help-card">
        <h1>Feeling uncomfortable?</h1>
        <p>
          Tap once. Staff or a trusted woman nearby will quietly come to you.
        </p>

        <div className="ring-outer">
          <div className="ring-inner">
            <button
              className="help-button"
              onClick={handleRequestHelp}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Sending..." : "Request Help"}
            </button>
          </div>
        </div>
        {requestError && <p role="alert">{requestError}</p>}

        <small>🔒 Only venue staff see your request</small>
      </section>

      <a className="emergency" href="tel:100">
        In an emergency, call 100
      </a>
    </main>
  );
}

export default HomePage;
