import { useEffect, useState } from "react";
import "./BkashPayment.css";

const BOOKINGS_API = "http://localhost:5000/api/bookings";

function formatMoney(value) {
  return `৳${Number(value).toLocaleString("en-BD")}`;
}

function formatDateTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusClass(status) {
  return String(status || "not-submitted")
    .toLowerCase()
    .replace(/\s+/g, "-");
}

export default function PaymentSection({ bookingId }) {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form fields
  const [senderNumber, setSenderNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [amount, setAmount] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  function goToLogin() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.hash = "#login";
  }

  // LOAD PAYMENT INFORMATION (total, advance, status, admin bKash number)
  async function loadPayment(showLoading = true) {
    const token = localStorage.getItem("token");

    if (showLoading) {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch(`${BOOKINGS_API}/${bookingId}/payment`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.status === 401) {
        goToLogin();
        return;
      }

      if (response.ok && data.success) {
        setInfo(data);
        // Pre-fill the amount with the advance, but only the first time
        setAmount((previous) => previous || String(data.advanceAmount));
      } else {
        setError(data.message || "Could not load the payment information.");
      }
    } catch (err) {
      setError(
        "Cannot reach the server. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  // SUBMIT bKASH PAYMENT DETAILS
  async function handleSubmit(event) {
    event.preventDefault();

    setFormError("");
    setSuccessMessage("");

    if (!senderNumber.trim() || !transactionId.trim() || !amount) {
      setFormError("Please fill in the bKash number, transaction ID and amount.");
      return;
    }

    const token = localStorage.getItem("token");

    setSubmitting(true);

    try {
      const response = await fetch(
        `${BOOKINGS_API}/${bookingId}/submit-payment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            senderNumber: senderNumber.trim(),
            transactionId: transactionId.trim(),
            amount: Number(amount),
          }),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        goToLogin();
        return;
      }

      if (response.ok && data.success) {
        setSuccessMessage(data.message);
        setSenderNumber("");
        setTransactionId("");
        await loadPayment(false);
      } else {
        setFormError(data.message || "Could not submit the payment details.");

        // 409 means the payment state changed, so refresh what the screen shows
        if (response.status === 409) {
          await loadPayment(false);
        }
      }
    } catch (err) {
      setFormError(
        "Cannot reach the server. Please make sure the backend is running."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // COPY THE ADMIN bKASH NUMBER
  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(info.adminBkashNumber);
      setCopyMessage("Copied!");
    } catch (err) {
      setCopyMessage("Could not copy. Please select the number and copy it.");
    }

    setTimeout(() => setCopyMessage(""), 2500);
  }

  useEffect(() => {
    loadPayment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId]);

  const numberNotSet = info && /x/i.test(info.adminBkashNumber);

  return (
    <div className="bkash-payment">
      <h4>Advance Payment</h4>

      {loading && <p>Loading payment information...</p>}

      {!loading && error && <p className="dashboard__error">{error}</p>}

      {!loading && !error && info && (
        <>
          {/* AMOUNTS AND STATUS */}
          <dl className="booking-item__details">
            <dt>Total estimated cost</dt>
            <dd>{formatMoney(info.totalCost)}</dd>

            <dt>Advance payment (20%)</dt>
            <dd>{formatMoney(info.advanceAmount)}</dd>

            <dt>Remaining (80%)</dt>
            <dd>
              {formatMoney(info.remainingBalance)} - pay in cash after the
              relocation
            </dd>

            <dt>Payment status</dt>
            <dd>
              <span
                className={`bkash-status bkash-status--${statusClass(
                  info.paymentStatus
                )}`}
              >
                {info.paymentStatus}
              </span>
            </dd>
          </dl>

          {/* STATUS MESSAGES */}
          {info.paymentStatus === "Pending" && (
            <>
              <p className="bkash-note">
                Your payment details were received. Your booking will be
                confirmed after the admin verifies your bKash payment.
              </p>

              <button
                type="button"
                className="dashboard__button dashboard__button--secondary"
                onClick={() => loadPayment(false)}
              >
                Refresh Status
              </button>
            </>
          )}

          {info.paymentStatus === "Approved" && (
            <p className="dashboard__success">
              Your payment was approved and your booking is confirmed.
            </p>
          )}

          {info.paymentStatus === "Rejected" && info.canSubmit && (
            <p className="dashboard__error">
              Your last payment was rejected. Please check your details and
              submit the payment information again.
            </p>
          )}

          {!info.canSubmit && info.paymentStatus === "Not Submitted" && (
            <p className="bkash-note">
              A payment cannot be submitted for this booking (booking status:{" "}
              {info.bookingStatus}).
            </p>
          )}

          {/* HOW TO PAY + FORM */}
          {info.canSubmit && (
            <>
              <ol className="bkash-steps">
                <li>
                  Open your own bKash app and send{" "}
                  <strong>{formatMoney(info.advanceAmount)}</strong> to the
                  number below.
                </li>
                <li>
                  Write down the transaction ID from the bKash confirmation
                  message.
                </li>
                <li>Fill in the form below and submit it.</li>
              </ol>

              <div className="bkash-number-box">
                <div>
                  <span className="bkash-label">MoveEase bKash number</span>
                  <strong className="bkash-number">
                    {info.adminBkashNumber}
                  </strong>
                </div>

                <button
                  type="button"
                  className="dashboard__button dashboard__button--secondary"
                  onClick={copyNumber}
                >
                  Copy Number
                </button>
              </div>

              {copyMessage && <p className="bkash-note">{copyMessage}</p>}

              {numberNotSet && (
                <p className="dashboard__error">
                  The MoveEase bKash number has not been set yet. Please do
                  not send money until it is shown here.
                </p>
              )}

              <p className="bkash-note">
                Never share your bKash PIN or OTP with anyone. MoveEase will
                never ask for them.
              </p>

              <form className="bkash-form" onSubmit={handleSubmit}>
                <div className="profile-field">
                  <label htmlFor={`bkash-sender-${bookingId}`}>
                    Your bKash number (the number you sent from)
                  </label>
                  <input
                    id={`bkash-sender-${bookingId}`}
                    type="tel"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    maxLength={20}
                    required
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor={`bkash-trx-${bookingId}`}>
                    Transaction ID
                  </label>
                  <input
                    id={`bkash-trx-${bookingId}`}
                    className="bkash-trx-input"
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="Example: ABC1234567"
                    maxLength={12}
                    required
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor={`bkash-amount-${bookingId}`}>
                    Amount sent (BDT)
                  </label>
                  <input
                    id={`bkash-amount-${bookingId}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>

                {formError && (
                  <p className="dashboard__error">{formError}</p>
                )}

                <div className="profile-actions">
                  <button
                    type="submit"
                    className="dashboard__button"
                    disabled={submitting}
                  >
                    {submitting ? "Submitting..." : "Submit Payment Details"}
                  </button>
                </div>
              </form>
            </>
          )}

          {successMessage && (
            <p className="dashboard__success">{successMessage}</p>
          )}

          {/* PAYMENT HISTORY */}
          {info.payments && info.payments.length > 0 && (
            <div className="bkash-history">
              <h5>Payment history</h5>

              <ul>
                {info.payments.map((payment) => (
                  <li key={payment.id}>
                    <span className="bkash-mono">
                      {payment.transaction_id}
                    </span>
                    {" · "}
                    {formatMoney(payment.amount)}
                    {" · "}
                    <span
                      className={`bkash-status bkash-status--${statusClass(
                        payment.payment_status
                      )}`}
                    >
                      {payment.payment_status}
                    </span>
                    {payment.payment_date && (
                      <span className="bkash-note">
                        {" "}
                        ({formatDateTime(payment.payment_date)})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}