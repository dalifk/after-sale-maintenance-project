import React from 'react';
import './About.css'; // Import the CSS file for styling

function About() {
  return (
    <div>
    <div className="about-container">
         
          
      <h1>About Us</h1>
      <p className="about-intro">
        Welcome to <strong>Maintonova</strong>, your trusted partner in after-sales maintenance solutions. 
        We are dedicated to helping businesses streamline their operations and enhance customer satisfaction 
        through innovative technology and exceptional service.
      </p>

      <div className="about-section">
        <h2>Our Mission</h2>
        <p>
          Our mission is to provide reliable, efficient, and customer-centric solutions that empower 
          businesses to focus on what they do best. We believe in building long-term relationships with 
          our clients by delivering value at every step.
        </p>
      </div>

      <div className="about-section">
        <h2>Our Team</h2>
        <p>
          At Maintonova, we have a team of experienced professionals who are passionate about technology 
          and customer service. From developers to support specialists, every team member is committed 
          to helping you succeed.
        </p>
      </div>

      <div className="about-section">
        <h2>Our Values</h2>
        <ul>
          <li><strong>Innovation</strong>: We constantly strive to improve and innovate our solutions.</li>
          <li><strong>Integrity</strong>: We believe in honesty, transparency, and ethical practices.</li>
          <li><strong>Customer Focus</strong>: Your success is our priority.</li>
          <li><strong>Collaboration</strong>: We work together to achieve the best results.</li>
        </ul>
      </div>

      <div className="cta">
        <h2>Want to Learn More?</h2>
        <p>Get in touch with us today to discover how we can help your business grow.</p>
      </div>
    </div>
    </div>
  );
}

export default About;