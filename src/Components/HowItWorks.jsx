
import {
  ClipboardList,
  SlidersHorizontal,
  MapPin,
  Truck
} from "lucide-react";

import "./HowItWorks.css";

const steps = [
  {
    number: "01",
    icon: ClipboardList,
    title: "Choose Your Package",
    description:
      "Select a package that matches your needs — Family, Bachelor, or Student."
  },
  {
    number: "02",
    icon: SlidersHorizontal,
    title: "Customize Your Services",
    description:
      "Choose the services you need, from packing and unpacking to loading and unloading."
  },
  {
    number: "03",
    icon: MapPin,
    title: "Confirm Moving Details",
    description:
      "Enter your pickup address, destination, moving date, and preferred vehicle."
  },
  {
    number: "04",
    icon: Truck,
    title: "Enjoy Your Move",
    description:
      "Our professional team takes care of your relocation from start to finish."
  }
];

export default function HowItWorks() {
  return (
    <section className="how-it-works" id="how-it-works">
      <div className="how-it-works__heading">
        <span className="how-it-works__tag">HOW IT WORKS</span>

        <h2>
          Your Move, <span>Made Easy.</span>
        </h2>

        <p>
          Moving to a new place has never been easier.
          Follow four simple steps with MoveEase.
        </p>
      </div>

      <div className="steps">
        {steps.map((step) => {
          const Icon = step.icon;

          return (
            <article className="step-card" key={step.number}>
              <div className="step-card__top">
                <span className="step-card__number">
                  {step.number}
                </span>

                <div className="step-card__icon">
                  <Icon size={29} strokeWidth={1.8} />
                </div>
              </div>

              <h3>{step.title}</h3>

              <p>{step.description}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
