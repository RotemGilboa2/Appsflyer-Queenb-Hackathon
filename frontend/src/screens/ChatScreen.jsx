import "./ChatScreen.css";

function ChatScreen() {
  return (
    <div className="chat-container">
      <header className="chat-header">
        <h1>Private Chat</h1>
      </header>
      <main className="chat-messages">
        <div className="message sent">
          I'm near the entrance of the building. Can you see me?
        </div>
        <div className="message received">
          I can come to you. Where are you?
        </div>
      </main>
      <div className="quick-replies">
        <button className="quick-reply">By the main door</button>
        <button className="quick-reply">Near the café</button>
        <button className="quick-reply">Please come quickly</button>
      </div>

      <footer className="chat-input">
        <input type="text" placeholder="Write a message..." />
        <button>Send</button>
      </footer>
    </div>
  );
}
export default ChatScreen;
