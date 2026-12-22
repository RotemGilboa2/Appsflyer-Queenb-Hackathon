import { useState } from "react";
import { signIn, signUp } from "./services/authService.js";
import "./LogIn.css";

const EMPTY_FORM = { name: "", email: "", password: "", confirm: "" };

function validate(form, isSignUp) {
  if (isSignUp && !form.name.trim()) return "Please enter your name";
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return "Please enter a valid email";
  if (form.password.length < 6) return "Password must be at least 6 characters";
  if (isSignUp && form.password !== form.confirm) return "Passwords do not match";
  return "";
}

function LogIn({ onBack, onLoginSuccess }) {
  const [mode, setMode] = useState("signin");
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const isSignUp = mode === "signup";

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  }

  function switchMode(newMode) {
    setMode(newMode);
    setForm(EMPTY_FORM);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const problem = validate(form, isSignUp);
    if (problem) {
      setError(problem);
      return;
    }
    setIsLoading(true);
    try {
      const user = await (isSignUp ? signUp(form) : signIn(form));
      onLoginSuccess?.(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  function renderField(name, label, type, autoComplete) {
    return (
      <label className="auth-field">
        {label}
        <input
          name={name}
          type={type}
          autoComplete={autoComplete}
          value={form[name]}
          onChange={handleChange}
          disabled={isLoading}
        />
      </label>
    );
  }

  return (
    <main className="auth">
      <button type="button" className="auth-back" onClick={onBack} disabled={isLoading}>
        ← Back
      </button>

      <header className="auth-header">
        <h1>Guardian {isSignUp ? "Sign Up" : "Sign In"}</h1>
        <p>Only signed-in guardians can see help requests.</p>
      </header>

      <div className="auth-tabs">
        <button
          type="button"
          className={isSignUp ? "" : "active"}
          onClick={() => switchMode("signin")}
          disabled={isLoading}
        >
          Sign In
        </button>
        <button
          type="button"
          className={isSignUp ? "active" : ""}
          onClick={() => switchMode("signup")}
          disabled={isLoading}
        >
          Sign Up
        </button>
      </div>

      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        {isSignUp && renderField("name", "Name", "text", "name")}
        {renderField("email", "Email", "email", "email")}
        {renderField("password", "Password", "password", isSignUp ? "new-password" : "current-password")}
        {isSignUp && renderField("confirm", "Confirm password", "password", "new-password")}

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="auth-submit" disabled={isLoading}>
          {isLoading ? "Please wait..." : isSignUp ? "Create account" : "Sign In"}
        </button>
      </form>
    </main>
  );
}

export default LogIn;
