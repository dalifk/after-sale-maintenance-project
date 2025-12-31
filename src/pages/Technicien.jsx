import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function Technicien() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        phone: "",
        experience: "",
    });
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);
        
        try {
            console.log('Submitting form data:', formData);
            const response = await axios.post("http://localhost:5000/api/technician/apply", formData);
            console.log('Server response:', response);
            
            if (response.status === 201) {
                alert("Application submitted successfully!");
                navigate("/home");
            }
        } catch (error) {
            console.error("Full error object:", error);
            if (error.response) {
                console.error("Error response data:", error.response.data);
                console.error("Error response status:", error.response.status);
                setError(error.response.data.error || "Error submitting application. Please try again.");
            } else if (error.request) {
                console.error("No response received:", error.request);
                setError("No response from server. Please check if the server is running.");
            } else {
                console.error("Error setting up request:", error.message);
                setError("Error submitting application. Please try again.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReset = () => {
        setFormData({
            full_name: "",
            email: "",
            phone: "",
            experience: "",
        });
        setError("");
    };

    return (
        <div className="form-container">
            <h1>Technician Application Form</h1>
            
            {error && (
                <div className="error-message">
                    <p>{error}</p>
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="full_name">Full Name</label>
                    <input
                        type="text"
                        id="full_name"
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div>
                    <label htmlFor="email">Email</label>
                    <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div>
                    <label htmlFor="phone">Phone Number</label>
                    <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div>
                    <label htmlFor="experience">Experience</label>
                    <textarea
                        id="experience"
                        name="experience"
                        value={formData.experience}
                        onChange={handleChange}
                        required
                    ></textarea>
                </div>
                <div className="flex gap-4">
                    <button
                        type="submit"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? 'Submitting...' : 'Submit Application'}
                    </button>
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={isSubmitting}
                    >
                        Reset
                    </button>
                </div>
            </form>
        </div>
    );
}

export default Technicien;