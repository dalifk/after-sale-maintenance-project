import React from 'react';
import { Link } from 'react-router-dom';
import { FiMail, FiPhone, FiMapPin } from 'react-icons/fi';

function Footer() {
  return (
    <footer>
      <div className="footer-links">
        <Link to="/">Home</Link>
        <Link to="/about">About Us</Link>
        <Link to="/get_started">Get Started</Link>
      </div>

      <div className="contact-info">
        <p>Contact Us</p>
        <div className="social-media">
          <a href="mailto:dalifk28@gmail.com">
            <FiMail />
          </a>
          <a href="tel:+27768667">
            <FiPhone />
          </a>
          <a href="https://maps.google.com" target="_blank" rel="noopener noreferrer">
            <FiMapPin />
          </a>
        </div>
      </div>

      <p>&copy; {new Date().getFullYear()} Maintonova. All rights reserved.</p>
    </footer>
  );
}

export default Footer;