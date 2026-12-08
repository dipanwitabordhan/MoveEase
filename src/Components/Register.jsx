import { useState } from "react";
import "./Login.css";

const API_URL = "http://localhost:5000/api/register";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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
        body: JSON.stringify({ name, email, phone, password })
      });

      const data = await response.json();

      if (response.ok) {
        setIsError(false);
        setMessage("Account created! Taking you to login...");
        setTimeout(() => {
          window.location.hash = "#login";
        }, 1500);
      } else {
        setIsError(true);
        setMessage(data.message || "Could not create the account.");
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
        <p className="login__subtitle">Create your account</p>

        <form onSubmit={handleSubmit}>
          <div className="login__field">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              type="text"
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="login__field">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="login__field">
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              type="tel"
              placeholder="Your phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="login__field">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              placeholder="Create a password"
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
            {loading ? "CREATING..." : "CREATE ACCOUNT"}
          </button>
        </form>

        <p className="login__switch">
          Already have an account? <a href="#login">Login</a>
        </p>

        <a href="#top" className="login__back">
          ← Back to Home
        </a>
      </div>
    </section>
  );
}