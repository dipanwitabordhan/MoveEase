
import {
  Package,
  PackageOpen,
  Truck,
  Users,
  ArrowRight
} from "lucide-react";

import "./Services.css";

const services = [
  {
    id: 1,
    icon: Package,
    title: "Packing",
    description:
      "Professional packing to keep your belongings safe and secure during the move."
  },
  {
    id: 2,
    icon: PackageOpen,
    title: "Unpacking",
    description:
      "Get help unpacking and arranging your belongings in your new home."
  },
  {
    id: 3,
    icon: Users,
    title: "Loading & Unloading",
    description:
      "Hire skilled workers to load and unload your furniture and household items."
  },
  {
    id: 4,
    icon: Truck,
    title: "Transportation",
    description:
      "Choose the right vehicle for safe and reliable transportation."
  }
];

export default function Services() {
  return (
    <section className="services" id="services">
      <div className="services__heading">
        <span className="services__tag">WHAT WE OFFER</span>

        <h2>
          Moving Made <span>Simple.</span>
        </h2>

        <p>
          Choose the services you need. We make your relocation
          easier, safer, and more convenient.
        </p>
      </div>

      <div className="services__grid">
        {services.map((service) => {
          const Icon = service.icon;

          return (
            <article className="service-card" key={service.id}>
              <div className="service-card__icon">
                <Icon size={30} strokeWidth={1.8} />
              </div>

              <h3>{service.title}</h3>

              <p>{service.description}</p>

              <a href="#quick-quote">
                Choose Service <ArrowRight size={17} />
              </a>
            </article>
          );
        })}
      </div>
    </section>
  );
}
