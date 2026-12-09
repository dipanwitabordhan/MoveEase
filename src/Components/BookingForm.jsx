import { useEffect, useState } from "react";
import {
  CalendarDays,
  MapPin,
  Phone,
  User,
  CheckCircle,
  CreditCard,
  Wallet,
  Copy,
  Hash,
} from "lucide-react";

import "./BookingForm.css";

const API_URL = "http://localhost:5000/api/bookings";
const PAYMENT_CONFIG_URL = "http://localhost:5000/api/payment-config";

const formatBDT = (amount) =>
  Number(amount || 0).toLocaleString("en-BD");

export default function BookingForm({
  selectedPackage,
  selectedServices,
  selectedVehicle,
  bookingDetails,
}) {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    pickup: "",
    destination: "",
    movingDate: "",
    notes: "",
    senderNumber: "",
    transactionId: "",
    paymentAmount: "",
  });

  const [submitted, setSubmitted] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Admin bKash number (comes from the backend, never typed in this file)
  const [adminBkash, setAdminBkash] = useState("");
  const [configLoading, setConfigLoading] = useState(false);
  const [configError, setConfigError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  const vehicleNames = {
    van: "Mini Van",
    pickup: "Pickup Truck",
    medium: "Medium Truck",
    large: "Large Truck",
  };

  const services = Array.isArray(selectedServices)
    ? selectedServices
    : [];

  const estimatedCost = Number(
    bookingDetails?.estimatedCost ?? 0
  );

  // Same calculation as the backend: 20% advance, rounded to 2 decimals
  const advanceAmount = Math.round(estimatedCost * 20) / 100;
  const remainingAmount =
    Math.round((estimatedCost - advanceAmount) * 100) / 100;

  const numberNotSet = adminBkash && /x/i.test(adminBkash);

  // LOAD THE ADMIN bKASH NUMBER
  async function loadPaymentConfig() {
    const token = localStorage.getItem("token");

    if (!token) {
      setConfigError("login");
      return;
    }

    setConfigLoading(true);
    setConfigError("");

    try {
      const response = await fetch(PAYMENT_CONFIG_URL, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.ok && data.success && data.adminBkashNumber) {
        setAdminBkash(data.adminBkashNumber);
      } else {
        setConfigError(
          data.message || "Could not load the MoveEase bKash number."
        );
      }
    } catch (error) {
      setConfigError(
        "Cannot connect to the server. Please make sure the backend is running."
      );
    } finally {
      setConfigLoading(false);
    }
  }

  useEffect(() => {
    loadPaymentConfig();
  }, []);

  // COPY THE ADMIN bKASH NUMBER
  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(adminBkash);
      setCopyMessage("Number copied!");
    } catch (error) {
      setCopyMessage("Could not copy. Please select the number and copy it.");
    }

    setTimeout(() => setCopyMessage(""), 2500);
  }

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrorMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSubmitted(false);

    if (bookingId) {
      setErrorMessage(
        "You have already submitted this booking."
      );
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setErrorMessage("login");
      return;
    }

    if (!selectedVehicle || !vehicleNames[selectedVehicle]) {
      setErrorMessage("Please select a valid vehicle.");
      return;
    }

    if (!(estimatedCost > 0)) {
      setErrorMessage(
        "The estimated cost has not been calculated yet. Please choose your package, vehicle and details first."
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pickupAddress: formData.pickup,
          destinationAddress: formData.destination,
          moveDate: formData.movingDate,
          packageName: selectedPackage
            ? selectedPackage.name
            : null,
          vehicleName: vehicleNames[selectedVehicle],
          services,
          floors: bookingDetails?.floors ?? 0,
          workers: bookingDetails?.workers ?? 3,
          distance: bookingDetails?.distance ?? 0,
          estimatedCost,
          senderNumber: formData.senderNumber,
          transactionId: formData.transactionId,
          paymentAmount: Number(formData.paymentAmount),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.bookingId) {
        setErrorMessage(
          data.message || "Could not submit your booking."
        );
        return;
      }

      setBookingId(data.bookingId);
      setSubmitted(true);
    } catch (error) {
      setErrorMessage(
        "Cannot connect to the server. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="booking-section" id="quick-quote">
      <div className="booking-container">

        <div className="booking-heading">
          <span className="section-tag">BOOK YOUR MOVE</span>
          <h2>Let's Plan Your Move</h2>
          <p>
            Share your moving details and let us help you
            plan a smooth and stress-free relocation.
          </p>
        </div>

        <div className="booking-layout">

          <form className="booking-form" onSubmit={handleSubmit}>
            <h3>Your Moving Details</h3>

            <div className="booking-field">
              <label htmlFor="booking-name">Full Name</label>
              <div className="booking-input">
                <User size={18} />
                <input
                  id="booking-name"
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  disabled={submitted}
                />
              </div>
            </div>

            <div className="booking-field">
              <label htmlFor="booking-phone">Phone Number</label>
              <div className="booking-input">
                <Phone size={18} />
                <input
                  id="booking-phone"
                  type="tel"
                  name="phone"
                  placeholder="01XXXXXXXXX"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  disabled={submitted}
                />
              </div>
            </div>

            <div className="booking-field">
              <label htmlFor="booking-pickup">Pickup Address</label>
              <div className="booking-input">
                <MapPin size={18} />
                <input
                  id="booking-pickup"
                  type="text"
                  name="pickup"
                  placeholder="Enter pickup address"
                  value={formData.pickup}
                  onChange={handleChange}
                  required
                  disabled={submitted}
                />
              </div>
            </div>

            <div className="booking-field">
              <label htmlFor="booking-destination">
                Destination Address
              </label>
              <div className="booking-input">
                <MapPin size={18} />
                <input
                  id="booking-destination"
                  type="text"
                  name="destination"
                  placeholder="Enter destination address"
                  value={formData.destination}
                  onChange={handleChange}
                  required
                  disabled={submitted}
                />
              </div>
            </div>

            <div className="booking-field">
              <label htmlFor="booking-date">Moving Date</label>
              <div className="booking-input">
                <CalendarDays size={18} />
                <input
                  id="booking-date"
                  type="date"
                  name="movingDate"
                  value={formData.movingDate}
                  onChange={handleChange}
                  min={new Date().toISOString().split("T")[0]}
                  required
                  disabled={submitted}
                />
              </div>
            </div>

            <div className="booking-field">
              <label htmlFor="booking-notes">
                Additional Notes (Optional)
              </label>
              <textarea
                id="booking-notes"
                name="notes"
                placeholder="Any special requirements?"
                value={formData.notes}
                onChange={handleChange}
                rows="4"
                disabled={submitted}
              />
            </div>

            {/* bKASH ADVANCE PAYMENT (inside the booking form) */}
            <div className="booking-payment">
              <h3>
                <CreditCard size={21} />
                Advance Payment (bKash)
              </h3>

              {!(estimatedCost > 0) ? (
                <p className="payment-safety-note">
                  Your payment details will appear here after the
                  estimated cost is calculated. Please choose your package,
                  vehicle and details first.
                </p>
              ) : (
                <>
                  <div className="payment-summary-row">
                    <span>Total Estimated Cost</span>
                    <strong>৳{formatBDT(estimatedCost)}</strong>
                  </div>

                  <div className="payment-summary-row advance-row">
                    <span>Advance to pay now (20%)</span>
                    <strong>৳{formatBDT(advanceAmount)}</strong>
                  </div>

                  <div className="payment-summary-row">
                    <span>Remaining (80%) - pay in cash after relocation</span>
                    <strong>৳{formatBDT(remainingAmount)}</strong>
                  </div>

                  <ol className="payment-steps">
                    <li>
                      Open your own bKash app and send{" "}
                      <strong>৳{formatBDT(advanceAmount)}</strong> to the
                      MoveEase number below.
                    </li>
                    <li>
                      Note the transaction ID from the bKash confirmation
                      message.
                    </li>
                    <li>
                      Enter your details below and press Submit Booking
                      Request.
                    </li>
                  </ol>

                  {/* ADMIN bKASH NUMBER */}
                  {configLoading && (
                    <p className="payment-safety-note">
                      Loading the MoveEase bKash number...
                    </p>
                  )}

                  {!configLoading && adminBkash && (
                    <div className="bkash-number-box">
                      <div>
                        <span className="bkash-number-label">
                          MoveEase bKash number
                        </span>
                        <strong className="bkash-number-value">
                          {adminBkash}
                        </strong>
                      </div>

                      <button
                        type="button"
                        className="bkash-copy-btn"
                        onClick={copyNumber}
                      >
                        <Copy size={15} />
                        Copy Number
                      </button>
                    </div>
                  )}

                  {copyMessage && (
                    <p className="payment-copy-message">{copyMessage}</p>
                  )}

                  {!configLoading && numberNotSet && (
                    <div className="booking-error">
                      <p>
                        The MoveEase bKash number has not been set yet.
                        Please do not send any money until it is shown here.
                      </p>
                    </div>
                  )}

                  {!configLoading && configError && (
                    <div className="booking-error">
                      {configError === "login" ? (
                        <p>
                          Please <a href="#login">login</a> to see the
                          MoveEase bKash number.
                        </p>
                      ) : (
                        <p>{configError}</p>
                      )}

                      <button
                        type="button"
                        className="bkash-copy-btn payment-retry-btn"
                        onClick={loadPaymentConfig}
                      >
                        Try Again
                      </button>
                    </div>
                  )}

                  <p className="payment-safety-note">
                    Never share your bKash PIN or OTP with anyone. MoveEase
                    will never ask for them. Your booking is confirmed only
                    after our admin verifies your payment.
                  </p>

                  <div className="payment-fields">
                    <div className="booking-field">
                      <label htmlFor="booking-sender">
                        Your bKash Number (the number you sent from)
                      </label>
                      <div className="booking-input">
                        <Phone size={18} />
                        <input
                          id="booking-sender"
                          type="tel"
                          name="senderNumber"
                          placeholder="01XXXXXXXXX"
                          value={formData.senderNumber}
                          onChange={handleChange}
                          maxLength={20}
                          required
                          disabled={submitted}
                        />
                      </div>
                    </div>

                    <div className="booking-field">
                      <label htmlFor="booking-trx">Transaction ID</label>
                      <div className="booking-input">
                        <Hash size={18} />
                        <input
                          id="booking-trx"
                          className="payment-trx"
                          type="text"
                          name="transactionId"
                          placeholder="Example: ABC1234567"
                          value={formData.transactionId}
                          onChange={handleChange}
                          maxLength={12}
                          required
                          disabled={submitted}
                        />
                      </div>
                    </div>

                    <div className="booking-field">
                      <label htmlFor="booking-amount">
                        Amount Sent (BDT)
                      </label>
                      <div className="booking-input">
                        <Wallet size={18} />
                        <input
                          id="booking-amount"
                          type="number"
                          name="paymentAmount"
                          min="0"
                          step="0.01"
                          placeholder={`Enter ${advanceAmount}`}
                          value={formData.paymentAmount}
                          onChange={handleChange}
                          required
                          disabled={submitted}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {!submitted && (
              <button
                type="submit"
                className="booking-submit"
                disabled={loading || !(estimatedCost > 0)}
              >
                {loading ? "Submitting..." : "Submit Booking Request"}
              </button>
            )}

            {errorMessage && (
              <div className="booking-error">
                {errorMessage === "login" ? (
                  <p>
                    Please <a href="#login">login</a> first to book your move.
                  </p>
                ) : (
                  <p>{errorMessage}</p>
                )}
              </div>
            )}

            {submitted && (
              <div className="booking-success">
                <CheckCircle size={22} />
                <div>
                  <strong>Booking Request Submitted!</strong>
                  <p>
                    Your booking number is #{bookingId}. We received your
                    bKash payment details. Payment status: Pending. Your
                    booking will be confirmed after our admin verifies your
                    payment.
                  </p>
                  <p>
                    If the payment is rejected, you can send new payment
                    details with a new transaction ID from My Bookings.
                  </p>
                </div>
              </div>
            )}
          </form>

          <aside className="booking-summary">
            <h3>Your Move Summary</h3>

            <div className="summary-item">
              <span>Package</span>
              <strong>
                {selectedPackage?.name || "Not selected"}
              </strong>
            </div>

            <div className="summary-item">
              <span>Vehicle</span>
              <strong>
                {vehicleNames[selectedVehicle] || "Not selected"}
              </strong>
            </div>

            <div className="summary-item">
              <span>Workers</span>
              <strong>
                {bookingDetails?.workers ?? 3} Workers
              </strong>
            </div>

            <div className="summary-item">
              <span>Moving Distance</span>
              <strong>
                {bookingDetails?.distance ?? 0} km
              </strong>
            </div>

            <div className="summary-item">
              <span>Estimated Cost</span>
              <strong>
                ৳{formatBDT(estimatedCost)}
              </strong>
            </div>

            <div className="summary-services">
              <span>Selected Services</span>

              {services.length > 0 ? (
                <ul>
                  {services.map((service) => (
                    <li key={service}>{service}</li>
                  ))}
                </ul>
              ) : (
                <p>No services selected</p>
              )}
            </div>

            <p className="summary-note">
              Review your selected package, vehicle, workers and services
              before submitting your booking request.
            </p>
          </aside>

        </div>
      </div>
    </section>
  );
}