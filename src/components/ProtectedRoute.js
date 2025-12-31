import React from 'react';
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ user, requiredRole, children }) => {
  console.log('ProtectedRoute - User:', user);
  console.log('ProtectedRoute - Required Role:', requiredRole);

  if (!user) {
    console.log('No user found, redirecting to login');
    return <Navigate to="/login" />;
  }

  if (requiredRole) {
    const userRole = user.role?.toLowerCase();
    console.log('User role:', userRole);
    console.log('Required role:', requiredRole.toLowerCase());

    if (userRole !== requiredRole.toLowerCase()) {
      console.log('User role does not match required role');
      // Redirect based on user's actual role
      if (userRole === 'admin') {
        return <Navigate to="/admin" />;
      } else if (userRole === 'technician') {
        return <Navigate to="/technician" />;
      } else {
        return <Navigate to="/profile" />;
      }
    }
  }

  console.log('Access granted to protected route');
  return children;
};

export default ProtectedRoute; 