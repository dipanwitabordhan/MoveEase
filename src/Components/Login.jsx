import { useState } from "react";
import "./Login.css";

const API_URL = "http://localhost:5000/api/login";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok && data.token) {
        localStorage.setItem("token", data.token);
        if (data.user) {
          localStorage.setItem("user", JSON.stringify(data.user));
        }
        setIsError(false);
        setMessage("Login successful!");
        setTimeout(() => {
          window.location.hash = "#dashboard";
        }, 1000);
      } else {
        setIsError(true);
        setMessage(data.message || "Invalid email or password.");
      }
    } catch (error) {
      setIsError(true);
      setMessage("Cannot reach the server. Please make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="login">
      <div className="login__card">
        <h1 className="login__logo">
          Move<span>Ease</span>
        </h1>
        <p className="login__subtitle">Login to your account</p>

        <form onSubmit={handleSubmit}>
          <div className="login__field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="login__field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {message && (
            <p
              className={
                isError
                  ? "login__message login__message--error"
                  : "login__message login__message--success"
              }
            >
              {message}
            </p>
          )}

          <button type="submit" className="login__submit" disabled={loading}>
            {loading ? "LOGGING IN..." : "LOGIN"}
          </button>
        </form>

        <p className="login__switch">
          Don't have an account? <a href="#register">Create an account</a>
        </p>

        <a href="#top" className="login__back">
          ← Back to Home
        </a>
      </div>
    </section>
  );
}