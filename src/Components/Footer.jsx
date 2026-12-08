
import {
  MapPin,
  Phone,
  Mail,
  ArrowUp
} from "lucide-react";

import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="footer-container">

        {/* Brand Section */}
        <div className="footer-brand">
          <a href="#home" className="footer-logo">
            MoveEase<span>.</span>
          </a>

          <p className="footer-description">
            Making your home relocation simple, safe,
            and stress-free. Move with confidence with MoveEase.
          </p>

          <div className="footer-socials">
            <a href="#contact" aria-label="Facebook">f</a>
            <a href="#contact" aria-label="Instagram">◎</a>
            <a href="#contact" aria-label="LinkedIn">in</a>
          </div>
        </div>

        {/* Quick Links */}
        <div className="footer-column">
          <h3>Quick Links</h3>

          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#packages">Packages</a>
        </div>

        {/* Our Services */}
        <div className="footer-column">
          <h3>Our Services</h3>

          <a href="#services">Packing</a>
          <a href="#services">Unpacking</a>
          <a href="#services">Loading & Unloading</a>
          <a href="#services">Transportation</a>
        </div>

        {/* Contact */}
        <div className="footer-column footer-contact">
          <h3>Contact Us</h3>

          <p>
            <MapPin size={17} />
            Sylhet, Bangladesh
          </p>

          <p>
            <Phone size={17} />
            +880 1XXXXXXXXX
          </p>

          <p>
            <Mail size={17} />
            support@moveease.com
          </p>
        </div>

      </div>

      {/* Bottom Section */}
      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} MoveEase.
          All rights reserved.
        </p>

        <a href="#home" className="back-to-top">
          Back to Top <ArrowUp size={16} />
        </a>
      </div>
    </footer>
  );
}
