
import { useState, useEffect } from "react";
import "./Dashboard.css";
import PaymentSection from "./PaymentSection";

const BOOKINGS_URL = "http://localhost:5000/api/bookings";
const PROFILE_URL = "http://localhost:5000/api/profile";

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function formatDate(dateText) {
  if (!dateText) return "";

  const [year, month, day] = dateText.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Dashboard() {
  const token = localStorage.getItem("token");
  const [user, setUser] = useState(getStoredUser);
  const [activeSection, setActiveSection] = useState("book");

  // My Bookings state
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsLoaded, setBookingsLoaded] = useState(false);
  const [bookingsError, setBookingsError] = useState("");

  // My Profile state
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");

  function goToLogin() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.hash = "#login";
  }

  async function loadBookings() {
    setBookingsLoading(true);
    setBookingsError("");

    try {
      const response = await fetch(BOOKINGS_URL, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.status === 401) {
        goToLogin();
        return;
      }

      if (response.ok && data.success && Array.isArray(data.bookings)) {
        setBookings(data.bookings);
        setBookingsLoaded(true);
      } else {
        setBookingsLoaded(false);
        setBookingsError(data.message || "Could not load your bookings.");
      }
    } catch (error) {
      setBookingsLoaded(false);
      setBookingsError(
        "Cannot reach the server. Please make sure the backend is running."
      );
    } finally {
      setBookingsLoading(false);
    }
  }

  async function loadProfile() {
    setProfileLoading(true);
    setProfileError("");

    try {
      const response = await fetch(PROFILE_URL, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.status === 401) {
        goToLogin();
        return;
      }

      if (response.ok && data.success && data.user) {
        setProfile(data.user);
      } else {
        setProfileError(data.message || "Could not load your profile.");
      }
    } catch (error) {
      setProfileError(
        "Cannot reach the server. Please make sure the backend is running."
      );
    } finally {
      setProfileLoading(false);
    }
  }

  function startEditing() {
    setFormName(profile.name || "");
    setFormPhone(profile.phone || "");
    setSaveError("");
    setProfileMessage("");
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setSaveError("");
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    setSaveError("");

    if (!formName.trim()) {
      setSaveError("Name is required.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(PROFILE_URL, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: formName, phone: formPhone }),
      });

      const data = await response.json();

      if (response.status === 401) {
        goToLogin();
        return;
      }

      if (response.ok && data.success && data.user) {
        setProfile(data.user);

        const updatedUser = { ...(user || {}), ...data.user };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setUser(updatedUser);

        setIsEditing(false);
        setProfileMessage(data.message || "Profile updated successfully!");
      } else {
        setSaveError(data.message || "Could not update your profile.");
      }
    } catch (error) {
      setSaveError(
        "Cannot reach the server. Please make sure the backend is running."
      );
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!token) {
      window.location.hash = "#login";
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      loadBookings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (token && activeSection === "bookings") {
      loadBookings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  useEffect(() => {
    if (token && activeSection === "profile") {
      setIsEditing(false);
      setSaveError("");
      setProfileMessage("");
      loadProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  if (!token) {
    return null;
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.hash = "#top";
  }

  const userName = user && user.name ? user.name : "there";

  return (
    <section className="dashboard">
      <aside className="dashboard__sidebar">
        <a href="#top" className="dashboard__logo">
          Move<span>Ease</span>
        </a>

        <nav className="dashboard__nav">
          <button
            type="button"
            className={
              activeSection === "book"
                ? "dashboard__link dashboard__link--active"
                : "dashboard__link"
            }
            onClick={() => setActiveSection("book")}
          >
            Book a Move
          </button>

          <button
            type="button"
            className={
              activeSection === "bookings"
                ? "dashboard__link dashboard__link--active"
                : "dashboard__link"
            }
            onClick={() => setActiveSection("bookings")}
          >
            My Bookings
          </button>

          <button
            type="button"
            className={
              activeSection === "profile"
                ? "dashboard__link dashboard__link--active"
                : "dashboard__link"
            }
            onClick={() => setActiveSection("profile")}
          >
            My Profile
          </button>

          <button
            type="button"
            className="dashboard__link dashboard__link--logout"
            onClick={handleLogout}
          >
            Logout
          </button>
        </nav>
      </aside>

      <main className="dashboard__main">
        <h1 className="dashboard__welcome">
          Welcome, <span>{userName}</span>!
        </h1>

        {activeSection === "book" && (
          <div className="dashboard__panel">
            <h2>Book a Move</h2>
            <p>
              Choose your package and vehicle, check the price, and send your
              booking request.
            </p>
            <a href="#quick-quote" className="dashboard__action">
              Start Booking
            </a>
          </div>
        )}

        {activeSection === "bookings" && (
          <div className="dashboard__panel dashboard__panel--wide">
            <h2>My Bookings</h2>

            {bookingsLoading && <p>Loading your bookings...</p>}

            {!bookingsLoading && bookingsError && (
              <p className="dashboard__error">{bookingsError}</p>
            )}

            {!bookingsLoading &&
              !bookingsError &&
              bookingsLoaded &&
              bookings.length === 0 && <p>You have no bookings yet.</p>}

            {!bookingsLoading &&
              !bookingsError &&
              bookingsLoaded &&
              bookings.length > 0 && (
                <div className="dashboard__bookings">
                  {bookings.map((booking) => (
                    <article className="booking-item" key={booking.id}>
                      <div className="booking-item__top">
                        <strong>Booking #{booking.id}</strong>
                        <span className="booking-item__status">
                          {booking.booking_status}
                        </span>
                      </div>

                      <dl className="booking-item__details">
                        <dt>Pickup</dt>
                        <dd>{booking.pickup_address}</dd>

                        <dt>Destination</dt>
                        <dd>{booking.destination_address}</dd>

                        <dt>Moving date</dt>
                        <dd>{formatDate(booking.move_date)}</dd>

                        <dt>Package</dt>
                        <dd>{booking.package_name || "No package"}</dd>

                        <dt>Vehicle</dt>
                        <dd>{booking.vehicle_name}</dd>

                        <dt>Services</dt>
                        <dd>
                          {booking.services && booking.services.length > 0
                            ? booking.services.join(", ")
                            : "None selected"}
                        </dd>

                        <dt>Distance</dt>
                        <dd>{Number(booking.distance)} km</dd>

                        <dt>Floors</dt>
                        <dd>{booking.floors}</dd>

                        <dt>Workers</dt>
                        <dd>{booking.workers}</dd>

                        <dt>Estimated cost</dt>
                        <dd>
                          ৳
                          {Number(booking.estimated_cost).toLocaleString(
                            "en-BD"
                          )}
                        </dd>
                      </dl>

                      {/* Payment information - UI only */}
                      <PaymentSection
                        bookingId={booking.id}
                        totalCost={booking.estimated_cost}
                      />
                    </article>
                  ))}
                </div>
              )}
          </div>
        )}

        {activeSection === "profile" && (
          <div className="dashboard__panel">
            <h2>My Profile</h2>

            {profileLoading && <p>Loading your profile...</p>}

            {!profileLoading && profileError && (
              <p className="dashboard__error">{profileError}</p>
            )}

            {!profileLoading && !profileError && profile && !isEditing && (
              <>
                {profileMessage && (
                  <p className="dashboard__success">{profileMessage}</p>
                )}

                <dl className="dashboard__details">
                  <dt>Name</dt>
                  <dd>{profile.name || "Not available"}</dd>

                  <dt>Email</dt>
                  <dd>{profile.email || "Not available"}</dd>

                  <dt>Phone</dt>
                  <dd>{profile.phone || "Not added yet"}</dd>
                </dl>

                <button
                  type="button"
                  className="dashboard__button"
                  onClick={startEditing}
                >
                  Edit Profile
                </button>
              </>
            )}

            {!profileLoading && !profileError && profile && isEditing && (
              <form className="profile-form" onSubmit={handleSaveProfile}>
                <div className="profile-field">
                  <label htmlFor="profile-name">Name</label>
                  <input
                    id="profile-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-email">
                    Email (cannot be changed)
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={profile.email}
                    readOnly
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-phone">Phone</label>
                  <input
                    id="profile-phone"
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                  />
                </div>

                {saveError && (
                  <p className="dashboard__error">{saveError}</p>
                )}

                <div className="profile-actions">
                  <button
                    type="submit"
                    className="dashboard__button"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    className="dashboard__button dashboard__button--secondary"
                    onClick={cancelEditing}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </main>
    </section>
  );
}
