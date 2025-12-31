import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Profile from './components/Profile';
import Admin from './components/Admin';
import TechnicianDashboard from './components/TechnicianDashboard';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          console.log('No token found');
          setLoading(false);
          return;
        }

        console.log('Checking authentication with token:', token);
        const response = await fetch('http://localhost:5000/api/user/profile', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!response.ok) {
          console.error('Authentication failed:', response.status);
          localStorage.removeItem('token');
          setUser(null);
          setLoading(false);
          return;
        }

        const userData = await response.json();
        console.log('User data received:', userData);
        setUser(userData);
      } catch (error) {
        console.error('Error checking authentication:', error);
        localStorage.removeItem('token');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const handleLogin = async (userData) => {
    try {
      console.log('Login attempt with data:', userData);
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Login failed');
      }

      const data = await response.json();
      console.log('Login successful, received data:', data);
      
      localStorage.setItem('token', data.token);
      setUser(data.user);

      // Role-based routing
      const role = data.user.role?.toLowerCase();
      console.log('User role:', role);
      
      if (role === 'admin') {
        navigate('/admin');
      } else if (role === 'technician') {
        navigate('/technician');
      } else {
        navigate('/profile');
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/login');
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="App">
      <Routes>
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={
          <ProtectedRoute user={user}>
            <Profile user={user} onLogout={handleLogout} />
          </ProtectedRoute>
        } />
        <Route path="/admin" element={
          <ProtectedRoute user={user} requiredRole="admin">
            <Admin user={user} onLogout={handleLogout} />
          </ProtectedRoute>
        } />
        <Route path="/technician" element={
          <ProtectedRoute user={user} requiredRole="technician">
            <TechnicianDashboard user={user} onLogout={handleLogout} />
          </ProtectedRoute>
        } />
        <Route path="/" element={<Navigate to={user ? "/profile" : "/login"} />} />
      </Routes>
    </div>
  );
}

export default App; 