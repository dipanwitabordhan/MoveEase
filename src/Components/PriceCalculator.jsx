
import { useEffect, useState } from "react";
import {
  Calculator,
  Users,
  MapPin,
  Truck,
  Navigation,
} from "lucide-react";
import "./PriceCalculator.css";

// Demo rates
const vehicleRates = {
  van: { name: "Mini Van", base: 1500, perKm: 40 },
  pickup: { name: "Pickup Truck", base: 2500, perKm: 55 },
  medium: { name: "Medium Truck", base: 4000, perKm: 75 },
  large: { name: "Large Truck", base: 6000, perKm: 100 },
};

const serviceRates = {
  Packing: 500,
  Unpacking: 400,
  Loading: 400,
  Unloading: 400,
};

const workerRates = {
  small: 700,
  medium: 800,
  large: 900,
  extra: 1000,
};

const workerRecommendations = {
  small: 2,
  medium: 3,
  large: 4,
  extra: 5,
};

export default function PriceCalculator({
  selectedPackage,
  selectedServices,
  selectedVehicle,
  moveSize,
  onSummaryChange,
}) {
  const [distance, setDistance] = useState(10);

  const [pickupAddress, setPickupAddress] = useState("");
  const [destinationAddress, setDestinationAddress] = useState("");

  const [distanceLoading, setDistanceLoading] = useState(false);
  const [distanceError, setDistanceError] = useState("");
  const [distanceSuccess, setDistanceSuccess] = useState(false);

  const [pickupFloor, setPickupFloor] = useState(1);
  const [destinationFloor, setDestinationFloor] = useState(1);

  const [pickupLift, setPickupLift] = useState(false);
  const [destinationLift, setDestinationLift] = useState(false);

  const [workers, setWorkers] = useState(3);

  const recommendedWorkers =
    (workerRecommendations[moveSize] || 3) +
    (
      (!pickupLift && pickupFloor >= 4) ||
      (!destinationLift && destinationFloor >= 4)
        ? 1
        : 0
    );

  useEffect(() => {
    setWorkers(recommendedWorkers);
  }, [recommendedWorkers]);

  const vehicle =
    vehicleRates[selectedVehicle] || vehicleRates.pickup;

  const vehicleCost = vehicle.base;
  const distanceCost = distance * vehicle.perKm;

  const floorCost =
    (pickupLift ? 0 : pickupFloor * 150) +
    (destinationLift ? 0 : destinationFloor * 150);

  const workerCost =
    workers * (workerRates[moveSize] || workerRates.medium);

  const serviceCost = (selectedServices || []).reduce(
    (total, service) => total + (serviceRates[service] || 0),
    0
  );

  const subtotal =
    vehicleCost +
    distanceCost +
    floorCost +
    workerCost +
    serviceCost;

  const discountRate =
    selectedPackage?.id === "family" ||
    selectedPackage?.id === "student"
      ? 0.05
      : selectedPackage?.id === "bachelor"
      ? 0.03
      : 0;

  const discount = subtotal * discountRate;
  const total = subtotal - discount;

  // Convert an address into coordinates using Photon
  const getCoordinates = async (address) => {
    const query = encodeURIComponent(address + ", Sylhet, Bangladesh");

    const response = await fetch(
      `https://photon.komoot.io/api/?q=${query}&limit=1&lat=24.8949&lon=91.8687`
    );

    if (!response.ok) {
      throw new Error("Could not search for this address.");
    }

    const data = await response.json();

    if (!data.features || data.features.length === 0) {
      throw new Error(
        `Location not found: ${address}. Please enter a more specific address.`
      );
    }

    const coordinates = data.features[0].geometry.coordinates;

    return {
      longitude: coordinates[0],
      latitude: coordinates[1],
    };
  };

  // Calculate road distance using OSRM
  const calculateDistance = async () => {
    if (!pickupAddress.trim() || !destinationAddress.trim()) {
      setDistanceError("Please enter both pickup and destination addresses.");
      return;
    }

    setDistanceLoading(true);
    setDistanceError("");
    setDistanceSuccess(false);

    try {
      const pickup = await getCoordinates(pickupAddress);
      const destination = await getCoordinates(destinationAddress);

      const routeUrl =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${pickup.longitude},${pickup.latitude};` +
        `${destination.longitude},${destination.latitude}` +
        `?overview=false`;

      const response = await fetch(routeUrl);

      if (!response.ok) {
        throw new Error("Unable to calculate road distance.");
      }

      const data = await response.json();

      if (data.code !== "Ok" || !data.routes?.length) {
        throw new Error(
          "No driving route found. Please check both addresses."
        );
      }

      const distanceInKm = data.routes[0].distance / 1000;

      setDistance(Number(distanceInKm.toFixed(2)));
      setDistanceSuccess(true);
    } catch (error) {
      setDistanceError(
        error.message || "Distance calculation failed. Please try again."
      );
    } finally {
      setDistanceLoading(false);
    }
  };

  // Send calculator details to App.jsx
  useEffect(() => {
    if (onSummaryChange) {
      onSummaryChange({
        distance,
        floors: pickupFloor + destinationFloor,
        workers,
        estimatedCost: Math.round(total),
        pickupAddress,
        destinationAddress,
      });
    }
  }, [
    distance,
    pickupFloor,
    destinationFloor,
    workers,
    total,
    pickupAddress,
    destinationAddress,
    onSummaryChange,
  ]);

  const money = (amount) =>
    `৳${Math.round(amount).toLocaleString("en-BD")}`;

  return (
    <section className="price-calculator" id="price-calculator">
      <div className="price-heading">
        <span>TRANSPARENT PRICING</span>

        <h2>
          Calculate Your <strong>Moving Cost</strong>
        </h2>

        <p>
          Enter your locations and moving details to calculate
          your estimated relocation cost.
        </p>
      </div>

      <div className="calculator-layout">
        <div className="calculator-inputs">

          {/* Automatic Distance Calculation */}
          <div className="calculator-field">
            <h3>
              <Navigation size={20} /> Automatic Road Distance
            </h3>

            <label>Pickup Address</label>

            <input
              type="text"
              placeholder="Example: Zindabazar, Sylhet"
              value={pickupAddress}
              onChange={(e) => {
                setPickupAddress(e.target.value);
                setDistanceSuccess(false);
                setDistanceError("");
              }}
            />

            <label>Destination Address</label>

            <input
              type="text"
              placeholder="Example: Amberkhana, Sylhet"
              value={destinationAddress}
              onChange={(e) => {
                setDestinationAddress(e.target.value);
                setDistanceSuccess(false);
                setDistanceError("");
              }}
            />

            <button
              type="button"
              className="recommend-worker-btn"
              onClick={calculateDistance}
              disabled={distanceLoading}
            >
              {distanceLoading
                ? "Calculating Distance..."
                : "Calculate Road Distance"}
            </button>

            {distanceError && (
              <p style={{ color: "#ff6b6b", marginTop: "10px" }}>
                {distanceError}
              </p>
            )}

            {distanceSuccess && (
              <p style={{ color: "#36c98f", marginTop: "10px" }}>
                Road distance calculated successfully!
              </p>
            )}

            <label>Calculated Distance (KM)</label>

            <input
              type="number"
              value={distance}
              readOnly
            />
          </div>

          {/* Pickup Floor */}
          <div className="calculator-field">
            <h3>Pickup Location</h3>

            <label>Which floor?</label>

            <input
              type="number"
              min="0"
              value={pickupFloor}
              onChange={(e) =>
                setPickupFloor(Math.max(0, Number(e.target.value)))
              }
            />

            <label className="lift-option">
              <input
                type="checkbox"
                checked={pickupLift}
                onChange={(e) => setPickupLift(e.target.checked)}
              />
              Lift available at pickup
            </label>
          </div>

          {/* Destination Floor */}
          <div className="calculator-field">
            <h3>Destination Location</h3>

            <label>Which floor?</label>

            <input
              type="number"
              min="0"
              value={destinationFloor}
              onChange={(e) =>
                setDestinationFloor(Math.max(0, Number(e.target.value)))
              }
            />

            <label className="lift-option">
              <input
                type="checkbox"
                checked={destinationLift}
                onChange={(e) => setDestinationLift(e.target.checked)}
              />
              Lift available at destination
            </label>
          </div>

          {/* Workers */}
          <div className="calculator-field">
            <h3>
              <Users size={20} /> Moving Workers
            </h3>

            <p className="worker-recommendation">
              Recommended workers:{" "}
              <strong>{recommendedWorkers}</strong>
            </p>

            <label>Choose number of workers</label>

            <input
              type="number"
              min={recommendedWorkers}
              max="20"
              value={workers}
              onChange={(e) =>
                setWorkers(
                  Math.max(
                    recommendedWorkers,
                    Math.min(20, Number(e.target.value))
                  )
                )
              }
            />

            <button
              type="button"
              className="recommend-worker-btn"
              onClick={() => setWorkers(recommendedWorkers)}
            >
              Use recommended workers
            </button>
          </div>
        </div>

        {/* Price Summary */}
        <div className="price-summary">
          <div className="price-summary__title">
            <Calculator size={23} />
            <h3>Price Breakdown</h3>
          </div>

          <div className="summary-detail">
            <span>
              <Truck size={16} /> {vehicle.name}
            </span>
            <strong>{money(vehicleCost)}</strong>
          </div>

          <div className="summary-detail">
            <span>Distance ({distance} km)</span>
            <strong>{money(distanceCost)}</strong>
          </div>

          <div className="summary-detail">
            <span>Floor / Stair Charges</span>
            <strong>{money(floorCost)}</strong>
          </div>

          <div className="summary-detail">
            <span>Workers ({workers})</span>
            <strong>{money(workerCost)}</strong>
          </div>

          <div className="summary-detail">
            <span>Additional Services</span>
            <strong>{money(serviceCost)}</strong>
          </div>

          <div className="summary-detail">
            <span>Package Discount</span>
            <strong>- {money(discount)}</strong>
          </div>

          <div className="summary-total">
            <span>Estimated Total</span>
            <strong>{money(total)}</strong>
          </div>

          <p className="price-disclaimer">
            This is an estimated price using sample rates.
            Final charges may vary after booking details are verified.
          </p>
        </div>
      </div>
    </section>
  );
}
