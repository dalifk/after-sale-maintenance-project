import { useState } from 'react';
import './PasswordInput.css';

const PasswordInput = ({ value, onChange, label, required, minLength, className }) => {
    const [showPassword, setShowPassword] = useState(false);

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    return (
        <div className={`password-input-group ${className || ''}`}>
            {label && <label htmlFor="password">{label}</label>}
            <div className="password-input-wrapper">
                <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    value={value}
                    onChange={onChange}
                    required={required}
                    minLength={minLength}
                />
                <button
                    type="button"
                    className="toggle-password"
                    onClick={togglePasswordVisibility}
                    tabIndex="-1"
                >
                    {showPassword ? "Hide" : "Show"}
                </button>
            </div>
            {minLength && (
                <small>Password must be at least {minLength} characters long</small>
            )}
        </div>
    );
};

export default PasswordInput; 