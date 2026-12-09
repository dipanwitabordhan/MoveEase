import { useEffect, useState } from "react";
import "./AdminDashboard.css";

const ADMIN_BOOKINGS_URL = "http://localhost:5000/api/admin/bookings";
const ADMIN_PAYMENTS_URL = "http://localhost:5000/api/admin/payments";

const STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];

function formatDate(dateText) {
  if (!dateText) return "Not available";

  const [year, month, day] = String(dateText).split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

// Used for payment_date and reviewed_at (they come from MySQL as date and time)
function formatDateTime(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatMoney(value) {
  return `৳${Number(value).toLocaleString("en-BD")}`;
}

export default function AdminDashboard() {
  const token = localStorage.getItem("token");

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [message, setMessage] = useState("");

  // bKash payment verification
  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paymentError, setPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [reviewingId, setReviewingId] = useState(null);

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.hash = "#login";
  }

  // LOAD BOOKINGS
  async function loadBookings() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(ADMIN_BOOKINGS_URL, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (response.ok && data.success) {
        setBookings(data.bookings || []);
      } else {
        setError(data.message || "Could not load bookings.");
      }
    } catch (err) {
      setError("Cannot connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  // LOAD bKASH PAYMENT REQUESTS
  async function loadPayments() {
    setPaymentsLoading(true);
    setPaymentError("");

    try {
      const response = await fetch(ADMIN_PAYMENTS_URL, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (response.ok && data.success) {
        setPayments(data.payments || []);
      } else {
        setPaymentError(data.message || "Could not load payment requests.");
      }
    } catch (err) {
      setPaymentError("Cannot connect to the server.");
    } finally {
      setPaymentsLoading(false);
    }
  }

  // REFRESH EVERYTHING
  function refreshAll() {
    loadBookings();
    loadPayments();
  }

  // UPDATE BOOKING STATUS
  async function updateStatus(bookingId, newStatus) {
    setUpdatingId(bookingId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${ADMIN_BOOKINGS_URL}/${bookingId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status: newStatus })
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (response.ok && data.success) {
        setBookings((previous) =>
          previous.map((booking) =>
            booking.id === bookingId
              ? { ...booking, booking_status: newStatus }
              : booking
          )
        );

        setMessage(`Booking #${bookingId} status updated successfully!`);
      } else {
        setError(data.message || "Could not update booking status.");
      }
    } catch (err) {
      setError("Could not connect to the server.");
    } finally {
      setUpdatingId(null);
    }
  }

  // APPROVE OR REJECT A bKASH PAYMENT
  async function reviewPayment(payment, action) {
    const question =
      action === "approve"
        ? `Approve the payment for Booking #${payment.booking_id}? The booking will become Confirmed.`
        : `Reject the payment for Booking #${payment.booking_id}? The booking will NOT be confirmed.`;

    if (!window.confirm(question)) return;

    setReviewingId(payment.payment_id);
    setPaymentError("");
    setPaymentMessage("");

    try {
      const response = await fetch(
        `${ADMIN_PAYMENTS_URL}/${payment.payment_id}/${action}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      // Reload the list in both cases so the screen always matches MySQL
      await loadPayments();

      if (response.ok && data.success) {
        setPaymentMessage(data.message);

        // An approved payment changes the booking status, so reload bookings too
        await loadBookings();
      } else {
        setPaymentError(data.message || "Could not update the payment request.");
      }
    } catch (err) {
      setPaymentError("Could not connect to the server.");
    } finally {
      setReviewingId(null);
    }
  }

  // INITIAL LOAD
  useEffect(() => {
    if (!token) {
      window.location.hash = "#login";
      return;
    }

    loadBookings();
    loadPayments();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // BOOKING STATISTICS
  const totalBookings = bookings.length;

  const pendingBookings = bookings.filter(
    (booking) => booking.booking_status === "Pending"
  ).length;

  const confirmedBookings = bookings.filter(
    (booking) => booking.booking_status === "Confirmed"
  ).length;

  const completedBookings = bookings.filter(
    (booking) => booking.booking_status === "Completed"
  ).length;

  // PAYMENT LISTS
  const pendingPayments = payments.filter(
    (payment) => payment.payment_status === "Pending"
  );

  const reviewedPayments = payments.filter(
    (payment) => payment.payment_status !== "Pending"
  );

  // One payment request card (used for pending and reviewed payments)
  function renderPaymentCard(payment) {
    const isPending = payment.payment_status === "Pending";
    const isReviewing = reviewingId === payment.payment_id;

    return (
      <article className="admin-booking-card" key={payment.payment_id}>
        <div className="admin-booking-top">
          <div>
            <h3>Booking #{payment.booking_id}</h3>
            <span>
              Payment request #{payment.payment_id} · Submitted{" "}
              {formatDateTime(payment.payment_date)}
            </span>
          </div>

          <span
            className={`admin-status admin-status--${String(
              payment.payment_status || "pending"
            ).toLowerCase()}`}
          >
            {payment.payment_status}
          </span>
        </div>

        <div className="admin-customer">
          <h4>Customer Information</h4>
          <p><strong>Name:</strong> {payment.customer_name}</p>
          <p><strong>Email:</strong> {payment.customer_email}</p>
          <p>
            <strong>Phone:</strong>{" "}
            {payment.customer_phone || "Not provided"}
          </p>
        </div>

        <div className="admin-booking-details">
          <h4>Payment Details</h4>

          <div className="admin-detail-grid">
            <p>
              <strong>Sender bKash Number:</strong>
              <span>{payment.sender_number || "Not available"}</span>
            </p>
            <p>
              <strong>Transaction ID:</strong>
              <span className="admin-mono">
                {payment.transaction_id || "Not available"}
              </span>
            </p>
            <p>
              <strong>Submitted Amount:</strong>
              <span>{formatMoney(payment.submitted_amount)}</span>
            </p>
            <p>
              <strong>Expected Advance (20%):</strong>
              <span>{formatMoney(payment.expected_advance)}</span>
            </p>
            <p>
              <strong>Total Estimated Cost:</strong>
              <span>{formatMoney(payment.estimated_cost)}</span>
            </p>
            <p>
              <strong>Booking Status:</strong>
              <span>{payment.booking_status}</span>
            </p>
            {!isPending && (
              <p>
                <strong>Reviewed At:</strong>
                <span>{formatDateTime(payment.reviewed_at)}</span>
              </p>
            )}
          </div>
        </div>

        {isPending && (
          <div className="admin-payment-actions">
            <button
              type="button"
              className="admin-approve-btn"
              onClick={() => reviewPayment(payment, "approve")}
              disabled={isReviewing}
            >
              Approve Payment
            </button>

            <button
              type="button"
              className="admin-reject-btn"
              onClick={() => reviewPayment(payment, "reject")}
              disabled={isReviewing}
            >
              Reject Payment
            </button>

            {isReviewing && (
              <span className="admin-updating">Updating...</span>
            )}
          </div>
        )}
      </article>
    );
  }

  if (!token) return null;

  return (
    <section className="admin-dashboard" id="admin-dashboard">

      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <a href="#admin-dashboard" className="admin-logo">
          Move<span>Ease</span>
        </a>

        <div className="admin-sidebar__label">ADMIN PANEL</div>

        <nav className="admin-nav">
          <a href="#admin-dashboard" className="admin-nav__link">
            Dashboard
          </a>

          <a href="#admin-payments" className="admin-nav__link">
            Payments
          </a>

          <a href="#admin-bookings" className="admin-nav__link">
            Bookings
          </a>

          <button
            type="button"
            className="admin-nav__link"
            onClick={refreshAll}
          >
            Refresh
          </button>

          <button
            type="button"
            className="admin-nav__link admin-nav__logout"
            onClick={logout}
          >
            Logout
          </button>
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-main">

        <header className="admin-header">
          <div>
            <p className="admin-header__eyebrow">
              MOVE EASE MANAGEMENT
            </p>

            <h1>Admin Dashboard</h1>

            <p>Manage customer bookings and moving requests.</p>
          </div>

          <button
            type="button"
            className="admin-refresh"
            onClick={refreshAll}
            disabled={loading || paymentsLoading}
          >
            Refresh
          </button>
        </header>

        {/* BOOKING STATISTICS */}
        <section className="admin-stats">
          <article className="admin-stat-card">
            <span>Total Bookings</span>
            <strong>{totalBookings}</strong>
          </article>

          <article className="admin-stat-card">
            <span>Pending</span>
            <strong>{pendingBookings}</strong>
          </article>

          <article className="admin-stat-card">
            <span>Confirmed</span>
            <strong>{confirmedBookings}</strong>
          </article>

          <article className="admin-stat-card">
            <span>Completed</span>
            <strong>{completedBookings}</strong>
          </article>
        </section>

        {/* bKASH PAYMENT VERIFICATION */}
        <section
          className="admin-bookings-section"
          id="admin-payments"
        >
          <div className="admin-section-heading">
            <div>
              <h2>bKash Payment Verification</h2>
              <p>
                Check each bKash transaction, then approve or reject the
                advance payment. Only an approved payment confirms a booking.
              </p>
            </div>

            <span className="admin-booking-count">
              {pendingPayments.length} pending
            </span>
          </div>

          {paymentMessage && (
            <p className="admin-success">{paymentMessage}</p>
          )}
          {paymentError && (
            <p className="admin-error">{paymentError}</p>
          )}

          {paymentsLoading && (
            <p className="admin-info">Loading payment requests...</p>
          )}

          {!paymentsLoading && (
            <>
              <h3 className="admin-payment-subheading admin-payment-subheading--first">
                Pending Payment Requests
              </h3>

              {pendingPayments.length === 0 ? (
                <p className="admin-info">No pending payment requests.</p>
              ) : (
                <div className="admin-bookings-list">
                  {pendingPayments.map(renderPaymentCard)}
                </div>
              )}

              {reviewedPayments.length > 0 && (
                <>
                  <h3 className="admin-payment-subheading">
                    Reviewed Payments
                  </h3>

                  <div className="admin-bookings-list">
                    {reviewedPayments.map(renderPaymentCard)}
                  </div>
                </>
              )}
            </>
          )}
        </section>

        {/* BOOKING MANAGEMENT */}
        <section
          className="admin-bookings-section"
          id="admin-bookings"
        >
          <div className="admin-section-heading">
            <div>
              <h2>All Bookings</h2>
              <p>View customer requests and manage their status.</p>
            </div>

            <span className="admin-booking-count">
              {totalBookings} bookings
            </span>
          </div>

          {message && <p className="admin-success">{message}</p>}
          {error && <p className="admin-error">{error}</p>}

          {loading && <p className="admin-info">Loading bookings...</p>}

          {!loading && !error && bookings.length === 0 && (
            <p className="admin-info">No bookings found.</p>
          )}

          {!loading && bookings.length > 0 && (
            <div className="admin-bookings-list">
              {bookings.map((booking) => (
                <article className="admin-booking-card" key={booking.id}>
                  <div className="admin-booking-top">
                    <div>
                      <h3>Booking #{booking.id}</h3>
                      <span>{formatDate(booking.move_date)}</span>
                    </div>

                    <span
                      className={`admin-status admin-status--${String(
                        booking.booking_status || "pending"
                      ).toLowerCase()}`}
                    >
                      {booking.booking_status}
                    </span>
                  </div>

                  <div className="admin-customer">
                    <h4>Customer Information</h4>
                    <p><strong>Name:</strong> {booking.customer_name}</p>
                    <p><strong>Email:</strong> {booking.customer_email}</p>
                    <p>
                      <strong>Phone:</strong>{" "}
                      {booking.customer_phone || "Not provided"}
                    </p>
                  </div>

                  <div className="admin-booking-details">
                    <h4>Moving Details</h4>

                    <div className="admin-detail-grid">
                      <p><strong>Pickup:</strong><span>{booking.pickup_address}</span></p>
                      <p><strong>Destination:</strong><span>{booking.destination_address}</span></p>
                      <p><strong>Package:</strong><span>{booking.package_name || "No package"}</span></p>
                      <p><strong>Vehicle:</strong><span>{booking.vehicle_name}</span></p>
                      <p>
                        <strong>Services:</strong>
                        <span>
                          {booking.services?.length
                            ? booking.services.join(", ")
                            : "None selected"}
                        </span>
                      </p>
                      <p><strong>Distance:</strong><span>{Number(booking.distance)} km</span></p>
                      <p><strong>Floors:</strong><span>{booking.floors}</span></p>
                      <p><strong>Workers:</strong><span>{booking.workers}</span></p>
                      <p>
                        <strong>Estimated Cost:</strong>
                        <span>
                          ৳{Number(booking.estimated_cost).toLocaleString("en-BD")}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="admin-status-control">
                    <label htmlFor={`status-${booking.id}`}>
                      Update Booking Status
                    </label>

                    <select
                      id={`status-${booking.id}`}
                      value={booking.booking_status}
                      onChange={(event) =>
                        updateStatus(booking.id, event.target.value)
                      }
                      disabled={updatingId === booking.id}
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    {updatingId === booking.id && (
                      <span className="admin-updating">Updating...</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

      </main>
    </section>
  );
}