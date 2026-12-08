
import {
  Home,
  Users,
  GraduationCap,
  Package,
  PackageOpen,
  Truck,
  Boxes
} from "lucide-react";

import "./PackageSelection.css";

const packages = [
  {
    id: "family",
    name: "Family Package",
    icon: Home,
    description: "A complete moving solution for families and larger homes.",
    recommended: [
      "Packing",
      "Loading",
      "Transportation",
      "Unloading",
      "Unpacking"
    ]
  },
  {
    id: "bachelor",
    name: "Bachelor Package",
    icon: Users,
    description: "A convenient moving solution for bachelors and small households.",
    recommended: ["Loading", "Transportation", "Unloading"]
  },
  {
    id: "student",
    name: "Student Package",
    icon: GraduationCap,
    description: "A simple and budget-friendly option for students.",
    recommended: ["Loading", "Transportation", "Unloading"]
  }
];

const availableServices = [
  { id: "packing", name: "Packing", icon: Package },
  { id: "unpacking", name: "Unpacking", icon: PackageOpen },
  { id: "loading", name: "Loading", icon: Boxes },
  { id: "unloading", name: "Unloading", icon: Boxes },
  { id: "transportation", name: "Transportation", icon: Truck }
];

export default function PackageSelection({
  selectedPackage,
  setSelectedPackage,
  selectedServices,
  setSelectedServices
}) {
  // Always use an array to prevent undefined errors
  const safeSelectedServices = Array.isArray(selectedServices)
    ? selectedServices
    : [];

  const choosePackage = (item) => {
    setSelectedPackage(item);
    setSelectedServices(item.recommended);
  };

  const toggleService = (serviceName) => {
    setSelectedServices((current) => {
      const currentServices = Array.isArray(current) ? current : [];

      return currentServices.includes(serviceName)
        ? currentServices.filter((service) => service !== serviceName)
        : [...currentServices, serviceName];
    });
  };

  return (
    <section className="packages" id="packages">
      <div className="packages__heading">
        <span className="packages__tag">FIND YOUR PERFECT PLAN</span>

        <h2>
          Choose Your <span>Moving Package</span>
        </h2>

        <p>
          Select a package that fits your move and customize
          the services according to your needs.
        </p>
      </div>

      <div className="package-grid">
        {packages.map((item) => {
          const Icon = item.icon;
          const isSelected = selectedPackage?.id === item.id;

          return (
            <article
              className={`package-card ${
                isSelected ? "package-card--selected" : ""
              }`}
              key={item.id}
            >
              <div className="package-card__icon">
                <Icon size={32} />
              </div>

              <h3>{item.name}</h3>
              <p>{item.description}</p>

              <button
                className="package-card__button"
                type="button"
                onClick={() => choosePackage(item)}
                aria-pressed={isSelected}
              >
                {isSelected ? "Selected" : "Choose Package"}
              </button>
            </article>
          );
        })}
      </div>

      <div className="customize">
        <div className="customize__heading">
          <span className="packages__tag">MAKE IT YOUR OWN</span>

          <h3>Customize Your Services</h3>

          <p>
            {selectedPackage
              ? `Your ${selectedPackage.name} includes suggested services. Add or remove anything you need.`
              : "Choose a package first. Then customize your services."}
          </p>
        </div>

        <div className="service-options">
          {availableServices.map((service) => {
            const Icon = service.icon;

            const isChecked = safeSelectedServices.includes(
              service.name
            );

            return (
              <label
                className={`service-option ${
                  isChecked ? "service-option--selected" : ""
                }`}
                key={service.id}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={!selectedPackage}
                  onChange={() => toggleService(service.name)}
                />

                <Icon size={23} />

                <span>{service.name}</span>
              </label>
            );
          })}
        </div>

        <div className="customize__summary">
          <h4>Your Selection</h4>

          {selectedPackage ? (
            <>
              <p>
                <strong>Package:</strong> {selectedPackage.name}
              </p>

              <p>
                <strong>Services:</strong>{" "}
                {safeSelectedServices.length
                  ? safeSelectedServices.join(", ")
                  : "No services selected"}
              </p>
            </>
          ) : (
            <p>Please select a package to get started.</p>
          )}
        </div>
      </div>
    </section>
  );
}
