import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import PasswordInput from '../components/PasswordInput';
import './AddTechnician.css';

function AddTechnician() {
    const { applicationId } = useParams();
    const navigate = useNavigate();
    const [application, setApplication] = useState(null);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        const fetchApplication = async () => {
            try {
                const user = JSON.parse(localStorage.getItem('user'));
                if (!user || !user.id) {
                    setError('No admin user found. Please log in again.');
                    return;
                }

                console.log('Fetching application with ID:', applicationId);
                const headers = { 
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    'Content-Type': 'application/json'
                };
                const response = await axios.get(
                    `http://localhost:5000/api/admin/technician-applications/${applicationId}`,
                    { headers }
                );
                console.log('Application data received:', response.data);
                setApplication(response.data);
            } catch (error) {
                console.error('Error fetching application:', error);
                setError(error.response?.data?.error || 'Error fetching application details');
            }
        };

        fetchApplication();
    }, [applicationId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (!user || !user.id) {
                setError('No admin user found. Please log in again.');
                return;
            }

            console.log('Submitting technician application:', {
                applicationId,
                user: {
                    id: user.id,
                    role: user.role
                }
            });

            const headers = { 
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            };
            
            // Add the technician (server will handle both adding technician and updating application status)
            const response = await axios.post(
                'http://localhost:5000/api/admin/add-technician',
                {
                    applicationId,
                    password
                },
                { headers }
            );

            console.log('Server response:', response.data);

            let successMessage = 'Technician added successfully!';
            if (response.data.emailSent) {
                successMessage += ' An email has been sent with their login details.';
            } else {
                successMessage += ' However, there was an issue sending the welcome email. Please provide the login details manually.';
            }

            setSuccess(successMessage);
            setTimeout(() => {
                navigate('/admin');
            }, 3000);
        } catch (error) {
            console.error('Error adding technician:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status,
                headers: error.config?.headers
            });
            
            let errorMessage = 'Error adding technician';
            if (error.response?.data?.error) {
                errorMessage = error.response.data.error;
            } else if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            }
            
            setError(errorMessage);
        }
    };

    if (error) {
        return (
            <div className="container">
                <div className="error-message">{error}</div>
                <button onClick={() => navigate('/admin')} className="back-button">
                    Back to Admin
                </button>
            </div>
        );
    }

    if (!application) {
        return (
            <div className="container">
                <div className="loading-message">Loading application details...</div>
            </div>
        );
    }

    return (
        <div className="container">
            <h1>Add Technician</h1>
            <div className="application-details">
                <h2>Application Details</h2>
                <p><strong>Name:</strong> {application.full_name}</p>
                <p><strong>Email:</strong> {application.email}</p>
                <p><strong>Phone:</strong> {application.phone}</p>
                <p><strong>Experience:</strong> {application.experience}</p>
            </div>

            <form onSubmit={handleSubmit} className="add-technician-form">
                <h2>Set Password</h2>
                {error && <div className="error-message">{error}</div>}
                {success && <div className="success-message">{success}</div>}
                
                <PasswordInput
                    label="Password:"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                />

                <div className="form-actions">
                    <button type="submit" className="submit-btn">
                        Add Technician
                    </button>
                    <button 
                        type="button" 
                        onClick={() => navigate('/admin')}
                        className="cancel-btn"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

export default AddTechnician; 