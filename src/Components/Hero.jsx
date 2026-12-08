
import {
  ArrowRight,
  Package,
  Truck,
  Users,
  ShieldCheck
} from "lucide-react";

import "./Hero.css";
import heroBackground from "../assets/moveease-hero-bg.jpg";

const benefits = [
  {
    id: 1,
    title: "Professional",
    subtitle: "Packing",
    icon: Package
  },
  {
    id: 2,
    title: "Safe",
    subtitle: "Transportation",
    icon: Truck
  },
  {
    id: 3,
    title: "Skilled",
    subtitle: "Moving Team",
    icon: Users
  },
  {
    id: 4,
    title: "Damage",
    subtitle: "Protection",
    icon: ShieldCheck
  }
];

export default function Hero() {
  return (
    <section className="hero" id="top">

      <div className="hero__background">
        <img
          src={heroBackground}
          alt="MoveEase home relocation truck travelling through a mountain road"
        />
      </div>

      <div className="hero__overlay"></div>

      <header className="navbar">

        <a href="#top" className="navbar__logo">
          <span className="navbar__symbol">////</span>
          <span className="navbar__name">
            Move<span>Ease</span>
          </span>
        </a>

        <nav className="navbar__links">
          <a href="#services">SERVICES</a>

          <a href="#how-it-works">HOW IT WORKS</a>

          <a href="#about">ABOUT</a>

          <a href="#contact">CONTACT</a>
        </nav>

        <div className="navbar__actions">
          <a href="#login" className="navbar__login">
            LOGIN
          </a>

          <a href="#quick-quote" className="navbar__demo">
            BOOK A DEMO
          </a>
        </div>

      </header>

      <div className="hero__content">

        <div className="hero__text">

          <h1>
            Your Move.
            <br />
            <span>Our Care.</span>
          </h1>

          <p>
            Reliable home relocation, from packing to delivery.
          </p>

          <div className="hero__underline"></div>

        </div>

        <a href="#quick-quote" className="hero__cta">
          <span>BOOK A DEMO</span>

          <span className="hero__arrow">
            <ArrowRight size={25} />
          </span>
        </a>

      </div>

      <div className="hero__benefits">

        {benefits.map((benefit) => {
          const Icon = benefit.icon;

          return (
            <div className="benefit" key={benefit.id}>

              <div className="benefit__icon">
                <Icon size={49} strokeWidth={1.8} />
              </div>

              <div className="benefit__text">
                <p>{benefit.title}</p>
                <p>{benefit.subtitle}</p>
              </div>

            </div>
          );
        })}

      </div>

    </section>
  );
}
