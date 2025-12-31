import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { requestService } from "../services/api";

function Get_started() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    tel: '',
    adresse: '',
    company: '',
    garantie: '',
    description: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await requestService.createRequest(formData);
      setSuccess("Request submitted successfully! We'll contact you soon.");
      
      // Clear form
      setFormData({
        name: '',
        email: '',
        tel: '',
        adresse: '',
        company: '',
        garantie: '',
        description: ''
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Error submitting request');
    }
  };

  return (
    <div>
      <div className="form-container">
        <form onSubmit={handleSubmit}>
          <h1>Submit a Maintenance Request</h1>
          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}
          
          <label htmlFor="name">Full Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <label htmlFor="email">Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <label htmlFor="tel">Phone Number</label>
          <input
            type="tel"
            name="tel"
            value={formData.tel}
            onChange={handleChange}
            required
          />

          <label htmlFor="adresse">Address</label>
          <input
            type="text"
            name="adresse"
            value={formData.adresse}
            onChange={handleChange}
            required
          />

          <label htmlFor="company">Company (Optional)</label>
          <input
            type="text"
            name="company"
            value={formData.company}
            onChange={handleChange}
          />

          <div className="warranty-section">
            <label>Is your product under warranty?</label>
            <div className="radio-group">
              <label>
                <input
                  type="radio"
                  name="garantie"
                  value="yes"
                  checked={formData.garantie === "yes"}
                  onChange={handleChange}
                  required
                />
                Yes
              </label>
              <label>
                <input
                  type="radio"
                  name="garantie"
                  value="no"
                  checked={formData.garantie === "no"}
                  onChange={handleChange}
                  required
                />
                No
              </label>
            </div>
          </div>

          <label htmlFor="description">Description of Issue</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
          />

          <button type="submit">Submit Request</button>
        </form>
      </div>
    </div>
  );
}

export default Get_started;