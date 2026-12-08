
import { useState } from "react";

const MOVE_TYPES = {
  full: { label: "Full Service", base: 5000, room: 1500 },
  loaders: { label: "Van + Loaders", base: 3500, room: 1000 },
  driver: { label: "Van + Driver Only", base: 2000, room: 300 }
};

const roundTo100 = (n) => Math.round(n / 100) * 100;

export default function QuickQuote() {
  const [form, setForm] = useState({
    pickup: "",
    destination: "",
    date: "",
    rooms: 1,
    type: "full"
  });

  const [estimate, setEstimate] = useState(null);

  const update = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
    setEstimate(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const selected = MOVE_TYPES[form.type];

    const total =
      selected.base +
      Number(form.rooms) * selected.room;

    setEstimate({
      low: roundTo100(total * 0.9),
      high: roundTo100(total * 1.1)
    });
  };

  return (
    <section className="quote" id="quote">
      <div className="container">

        <div className="quote-card">

          <span className="hero-tag">PLAN YOUR MOVE</span>

          <h2>
            Get Your <span className="orange">Free Quote</span>
          </h2>

          <p className="sub">
            Tell us a little about your move.
            Get an estimated price without signing up.
          </p>

          <form onSubmit={handleSubmit}>

            <div className="form-grid">

              <div className="field">
                <label>Pickup Location</label>
                <input
                  name="pickup"
                  value={form.pickup}
                  onChange={update}
                  placeholder="Enter pickup location"
                  required
                />
              </div>

              <div className="field">
                <label>Destination</label>
                <input
                  name="destination"
                  value={form.destination}
                  onChange={update}
                  placeholder="Enter destination"
                  required
                />
              </div>

              <div className="field">
                <label>Moving Date</label>
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={update}
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>

              <div className="field">
                <label>Number of Rooms</label>
                <input
                  type="number"
                  name="rooms"
                  min="1"
                  max="10"
                  value={form.rooms}
                  onChange={update}
                  required
                />
              </div>

              <div className="field full">
                <label>Moving Service</label>
                <select
                  name="type"
                  value={form.type}
                  onChange={update}
                >
                  {Object.entries(MOVE_TYPES).map(
                    ([key, item]) => (
                      <option key={key} value={key}>
                        {item.label}
                      </option>
                    )
                  )}
                </select>
              </div>

            </div>

            <button type="submit" className="primary-btn">
              Calculate My Estimate →
            </button>

          </form>

          {estimate && (
            <div className="result">
              <span>Your Estimated Moving Cost</span>

              <strong>
                ৳{estimate.low.toLocaleString("en-BD")}
                {" - "}
                ৳{estimate.high.toLocaleString("en-BD")}
              </strong>

              <small>
                This is a sample estimate, not a confirmed price.
              </small>
            </div>
          )}

          <p className="note">
            No registration required to view your estimate.
          </p>

        </div>
      </div>
    </section>
  );
}
