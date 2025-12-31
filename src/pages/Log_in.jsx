import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function Log_in({ setIsAuthenticated }) {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        
        // Clear error when user starts typing
        if (error) {
            setError('');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Validate email format
        if (!validateEmail(formData.email)) {
            setError('Please enter a valid email address');
            return;
        }

        // Validate password
        if (formData.password.length < 6) {
            setError('Password must be at least 6 characters long');
            return;
        }

        setLoading(true);

        try {
            console.log('Starting login process...');
            const response = await axios.post('http://localhost:5000/api/auth/login', formData);
            console.log('Server response:', response.data);
            
            if (!response.data || !response.data.token || !response.data.user) {
                console.error('Invalid response format:', response.data);
                setError('Invalid server response');
                return;
            }

            // Store token and user data
            localStorage.setItem('token', response.data.token);
            localStorage.setItem('user', JSON.stringify(response.data.user));
            setIsAuthenticated(true);
            
            // Verify storage
            const storedToken = localStorage.getItem('token');
            const storedUser = JSON.parse(localStorage.getItem('user'));
            console.log('Verified stored data:', {
                token: storedToken ? 'present' : 'missing',
                user: storedUser
            });
            
            if (!storedToken || !storedUser || !storedUser.id || !storedUser.role) {
                console.error('Auth data not properly stored');
                setError('Error storing authentication data');
                return;
            }

            // Add a small delay before navigation to ensure storage is complete
            setTimeout(() => {
                // Navigate based on role
                if (storedUser.role === 'admin') {
                    navigate('/admin', { replace: true });
                } else if (storedUser.role === 'technician') {
                    navigate('/technician', { replace: true });
                } else {
                    navigate('/profile', { replace: true });
                }
            }, 100);
        } catch (err) {
            console.error('Login error:', {
                message: err.message,
                response: err.response?.data,
                status: err.response?.status,
                headers: err.response?.headers
            });

            // Handle specific error cases
            if (err.response?.status === 401) {
                setError('Invalid email or password');
            } else if (err.response?.status === 500) {
                setError('Server error. Please try again later.');
            } else if (!err.response) {
                setError('Network error. Please check your connection.');
            } else {
                setError(err.response?.data?.error || 'An error occurred during login');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleReset = (e) => {
        e.preventDefault();
        setFormData({ email: '', password: '' });
        setError('');
    };

    return (
        <div>
            <div className="form-container">
                <form onSubmit={handleSubmit}>
                    <h1>Log in</h1>
                    {error && <div className="error-message">{error}</div>}
                    <label htmlFor="email">Email</label>
                    <input
                        type="email"
                        name="email"
                        placeholder="exemple@exemple.com"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        disabled={loading}
                    />
                    <label htmlFor="password">Password</label>
                    <input
                        type="password"
                        name="password"
                        placeholder="***********"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        disabled={loading}
                    />
                    <button 
                        type="submit" 
                        disabled={loading}
                        className={loading ? 'loading' : ''}
                    >
                        {loading ? 'Logging in...' : 'Submit'}
                    </button>
                    <button 
                        type="reset" 
                        onClick={handleReset}
                        disabled={loading}
                    >
                        Reset
                    </button>
                </form>
                <div className="signup-link">
                    <p>Don't have an account?{' '}
                        <button
                            onClick={() => navigate('/signup')}
                            className="signup-button"
                            disabled={loading}
                        >
                            Sign up
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Log_in;