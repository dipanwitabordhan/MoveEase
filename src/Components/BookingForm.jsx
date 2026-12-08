
import { useState } from "react";
import {
  CalendarDays,
  MapPin,
  Phone,
  User,
  CheckCircle,
  CreditCard,
  Wallet,
} from "lucide-react";

import "./BookingForm.css";

const API_URL = "http://localhost:5000/api/bookings";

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
  });

  const [submitted, setSubmitted] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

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

  const advanceAmount = Math.round(estimatedCost * 0.2);
  const remainingAmount = estimatedCost - advanceAmount;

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

            {!submitted && (
              <button
                type="submit"
                className="booking-submit"
                disabled={loading}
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
              <>
                <div className="booking-success">
                  <CheckCircle size={22} />
                  <div>
                    <strong>Booking Request Submitted!</strong>
                    <p>
                      Your booking number is #{bookingId}.
                      We have received your booking request.
                    </p>
                  </div>
                </div>

                <div className="booking-payment">
                  <h3>
                    <CreditCard size={21} />
                    Payment Information
                  </h3>

                  <div className="payment-summary-row">
                    <span>Total Estimated Cost</span>
                    <strong>৳{formatBDT(estimatedCost)}</strong>
                  </div>

                  <div className="payment-summary-row advance-row">
                    <span>Advance (20%)</span>
                    <strong>৳{formatBDT(advanceAmount)}</strong>
                  </div>

                  <div className="payment-summary-row">
                    <span>Remaining (80%)</span>
                    <strong>৳{formatBDT(remainingAmount)}</strong>
                  </div>

                  <div className="demo-payment-option">
                    <div className="demo-payment-icon">
                      <Wallet size={23} />
                    </div>
                    <div>
                      <strong>bKash</strong>
                      <p>Online payment coming soon</p>
                    </div>
                  </div>

                  <p className="demo-payment-note">
                    Payment information is displayed for demonstration
                    purposes only. Online payment is not currently active.
                    No money has been collected.
                  </p>
                </div>
              </>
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
