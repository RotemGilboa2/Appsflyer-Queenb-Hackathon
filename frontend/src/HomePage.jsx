
import { useState } from 'react'
import './HomePage.css'

function HomePage() {
  const [isChatOpen, setIsChatOpen] = useState(false)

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
          <strong>Luna Bar</strong>
        </div>
        <button className="change-button">Change</button>
      </section>

      <section className="help-card">
        <h1>Feeling uncomfortable?</h1>
        <p>Tap once. Staff or a trusted woman nearby will quietly come to you.</p>

        <div className="ring-outer">
          <div className="ring-inner">
<button className="help-button" onClick={() => setIsChatOpen(true)}>



            </button>
          </div>
        </div>

        <small>🔒 Only venue staff see your request</small>
      </section>

      <a className="emergency" href="tel:100">In an emergency, call 100</a>

      {isChatOpen && (
        <div className="chat-window">
          <button className="change-button" onClick={() => setIsChatOpen(false)}>
            Close
          </button>
          <p>Chat goes here</p>
        </div>
      )}
    </main>
  )
}

export default HomePage
