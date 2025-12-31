import React, { useState, useEffect } from 'react';
import axios from 'axios';

const TechnicianDashboard = ({ user, onLogout }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      console.log('Fetching requests with token:', token);

      if (!token) {
        console.error('No token found');
        setError('Authentication required');
        return;
      }

      const response = await axios.get('http://localhost:5000/api/technician/requests', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('Requests response:', response.data);
      setRequests(response.data);
      setError('');
    } catch (error) {
      console.error('Error fetching requests:', error);
      if (error.response?.status === 401) {
        setError('Session expired. Please log in again.');
        onLogout();
      } else {
        setError(error.response?.data?.error || 'Error fetching requests');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (requestId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      console.log('Updating status with token:', token);

      if (!token) {
        console.error('No token found');
        setError('Authentication required');
        return;
      }

      await axios.put(
        `http://localhost:5000/api/technician/requests/${requestId}/status`,
        { status: newStatus },
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      // Refresh the requests list
      fetchRequests();
    } catch (error) {
      console.error('Error updating status:', error);
      setError(error.response?.data?.error || 'Error updating status');
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="technician-dashboard">
      <h1>Technician Dashboard</h1>
      {error && <div className="error">{error}</div>}
      <div className="requests-list">
        <h2>Assigned Requests</h2>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Description</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map(request => (
              <tr key={request.id_request}>
                <td>{request.id_request}</td>
                <td>{request.description}</td>
                <td>{request.status}</td>
                <td>
                  <select
                    value={request.status}
                    onChange={(e) => handleStatusChange(request.id_request, e.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TechnicianDashboard; 