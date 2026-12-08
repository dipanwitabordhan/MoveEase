
import { useState } from "react";
import {
  Truck,
  CarFront,
  Container,
  CheckCircle2,
  Sparkles
} from "lucide-react";

import "./VehicleSelection.css";

const vehicles = [
  {
    id: "van",
    name: "Mini Van",
    capacity: "Small moves",
    description: "Ideal for a few boxes, bags and small furniture.",
    icon: CarFront
  },
  {
    id: "pickup",
    name: "Pickup Truck",
    capacity: "Small to medium moves",
    description: "Suitable for bachelor and student relocations.",
    icon: Truck
  },
  {
    id: "medium",
    name: "Medium Truck",
    capacity: "Medium moves",
    description: "A good choice for apartments and family belongings.",
    icon: Truck
  },
  {
    id: "large",
    name: "Large Truck",
    capacity: "Large moves",
    description: "Designed for larger homes and more furniture.",
    icon: Container
  }
];

const recommendation = {
  small: "van",
  medium: "pickup",
  large: "medium",
  extra: "large"
};

export default function VehicleSelection({
  selectedVehicle,
  setSelectedVehicle,
  moveSize,
  setMoveSize
}) {
  const [mode, setMode] = useState("manual");

  const recommendedVehicle = recommendation[moveSize];

  const activeVehicle =
    mode === "recommend"
      ? recommendedVehicle
      : selectedVehicle;

  const selectedDetails = vehicles.find(
    (vehicle) => vehicle.id === activeVehicle
  );

  const chooseMode = (newMode) => {
    setMode(newMode);

    if (newMode === "recommend") {
      setSelectedVehicle(recommendedVehicle);
    }
  };

  const changeMoveSize = (size) => {
    setMoveSize(size);

    if (mode === "recommend") {
      setSelectedVehicle(recommendation[size]);
    }
  };

  return (
    <section className="vehicle-section" id="vehicles">
      <div className="vehicle-heading">
        <span className="vehicle-tag">CHOOSE YOUR VEHICLE</span>

        <h2>
          The Right Vehicle for <span>Your Move.</span>
        </h2>

        <p>
          Select your preferred vehicle or let MoveEase
          recommend the right one for your belongings.
        </p>
      </div>

      <div className="vehicle-mode">
        <button
          type="button"
          className={mode === "manual" ? "mode-btn active" : "mode-btn"}
          onClick={() => chooseMode("manual")}
        >
          Choose Manually
        </button>

        <button
          type="button"
          className={mode === "recommend" ? "mode-btn active" : "mode-btn"}
          onClick={() => chooseMode("recommend")}
        >
          <Sparkles size={17} />
          Recommend for Me
        </button>
      </div>

      {mode === "recommend" && (
        <div className="vehicle-recommendation">
          <h3>How much stuff are you moving?</h3>

          <p>Choose an approximate moving size.</p>

          <div className="move-size-options">
            {[
              { id: "small", label: "Few Items" },
              { id: "medium", label: "Small Home" },
              { id: "large", label: "Family Home" },
              { id: "extra", label: "Large Household" }
            ].map((size) => (
              <button
                type="button"
                key={size.id}
                className={
                  moveSize === size.id
                    ? "size-option selected"
                    : "size-option"
                }
                onClick={() => changeMoveSize(size.id)}
              >
                {size.label}
              </button>
            ))}
          </div>

          <p className="recommendation-note">
            <Sparkles size={16} />
            Recommended vehicle:{" "}
            <strong>
              {vehicles.find((v) => v.id === recommendedVehicle)?.name}
            </strong>
          </p>
        </div>
      )}

      <div className="vehicle-grid">
        {vehicles.map((vehicle) => {
          const Icon = vehicle.icon;
          const isSelected = activeVehicle === vehicle.id;

          return (
            <button
              type="button"
              key={vehicle.id}
              className={`vehicle-card ${isSelected ? "vehicle-card--selected" : ""}`}
              onClick={() => {
                setSelectedVehicle(vehicle.id);
                setMode("manual");
              }}
              aria-pressed={isSelected}
            >
              <div className="vehicle-card__top">
                <div className="vehicle-icon">
                  <Icon size={34} />
                </div>

                {isSelected && (
                  <CheckCircle2 size={22} className="vehicle-check" />
                )}
              </div>

              <h3>{vehicle.name}</h3>
              <span className="vehicle-capacity">
                {vehicle.capacity}
              </span>

              <p>{vehicle.description}</p>

              <span className="vehicle-select-label">
                {isSelected ? "Selected" : "Select Vehicle"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="vehicle-summary">
        <div>
          <span className="summary-label">YOUR SELECTED VEHICLE</span>
          <h3>{selectedDetails?.name}</h3>
          <p>{selectedDetails?.description}</p>
        </div>

        <CheckCircle2 size={28} />
      </div>
    </section>
  );
}
