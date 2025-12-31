import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import TechnicianAssignments from './TechnicianAssignments';

function Admin() {
    const [users, setUsers] = useState([]);
    const [requests, setRequests] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [technicianApplications, setTechnicianApplications] = useState([]);
    const [technicians, setTechnicians] = useState([]);
    const [activeTab, setActiveTab] = useState('users');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        // Check if user is logged in and is admin
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        console.log('Admin component - User data from localStorage:', user);
        
        if (!user.id || user.role?.toLowerCase() !== 'admin') {
            console.log('Admin component - User not authorized:', { 
                hasId: !!user.id, 
                role: user.role 
            });
            navigate('/log_in');
            return;
        }

        console.log('Admin component - User authorized, fetching data...');
        fetchUsers();
        fetchRequests();
        fetchReviews();
        fetchTechnicianApplications();
        fetchTechnicians();
    }, [navigate]);

    const fetchUsers = async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (!user || !user.id) {
                console.error('No user data found in localStorage');
                return;
            }
            console.log('Fetching users with user ID:', user.id);
            const response = await fetch('http://localhost:5000/api/admin/users', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to fetch users');
            }
            const data = await response.json();
            setUsers(data);
        } catch (error) {
            console.error('Error fetching users:', error);
            setError(error.message);
        }
    };

    const fetchRequests = async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (!user || !user.id) {
                console.error('No user data found in localStorage');
                return;
            }
            console.log('Fetching requests with user ID:', user.id);
            const response = await fetch('http://localhost:5000/api/admin/requests', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to fetch requests');
            }
            const data = await response.json();
            setRequests(data);
        } catch (error) {
            console.error('Error fetching requests:', error);
            setError(error.message);
        }
    };

    const fetchReviews = async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (!user || !user.id) {
                console.error('No user data found in localStorage');
                return;
            }
            console.log('Fetching reviews with user ID:', user.id);
            const response = await fetch('http://localhost:5000/api/admin/reviews', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to fetch reviews');
            }
            const data = await response.json();
            setReviews(data);
        } catch (error) {
            console.error('Error fetching reviews:', error);
            setError(error.message);
        }
    };

    const fetchTechnicianApplications = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/admin/technician-applications', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (!response.ok) {
                throw new Error('Failed to fetch applications');
            }
            const data = await response.json();
            setTechnicianApplications(data);
        } catch (error) {
            console.error('Error fetching applications:', error);
            setError(error.message);
        }
    };

    const fetchTechnicians = async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (!user || !user.id) {
                console.error('No user data found in localStorage');
                return;
            }
            const response = await fetch('http://localhost:5000/api/admin/technicians', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to fetch technicians');
            }
            const data = await response.json();
            setTechnicians(data);
        } catch (error) {
            console.error('Error fetching technicians:', error);
            setError(error.message);
        }
    };

    const handleDeleteUser = async (userId) => {
        if (!window.confirm('Are you sure you want to delete this user?')) {
            return;
        }

        try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (!user || !user.id) {
                setError('No admin user found. Please log in again.');
                return;
            }

            console.log('Delete user request details:', {
                userIdToDelete: userId,
                adminUserId: user.id,
                usersList: users
            });

            const response = await axios.delete(`http://localhost:5000/api/admin/users/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            console.log('Delete response:', response.data);
            setSuccess('User deleted successfully');
            // Refresh the users list
            await fetchUsers();
        } catch (err) {
            console.error('Error deleting user:', {
                error: err,
                response: err.response?.data,
                status: err.response?.status,
                userId: userId
            });
            const errorMessage = err.response?.data?.error || err.response?.data?.message || err.message;
            setError('Failed to delete user: ' + errorMessage);
        }
    };

    const handleUpdateRequestStatus = async (requestId, newStatus) => {
        try {
            await axios.put(`http://localhost:5000/api/admin/requests/${requestId}`, 
                { status: newStatus },
                {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                }
            );
            setSuccess('Request status updated successfully');
            fetchRequests();
        } catch (err) {
            console.error('Error updating request status:', err);
            setError('Failed to update request status: ' + (err.response?.data?.error || err.message));
        }
    };

    const handleApplicationStatus = async (applicationId, status) => {
        try {
            const response = await fetch(`http://localhost:5000/api/admin/technician-applications/${applicationId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status })
            });
            if (!response.ok) {
                throw new Error('Failed to update application status');
            }
            setSuccess('Application status updated successfully');
            fetchTechnicianApplications();
        } catch (error) {
            console.error('Error updating application:', error);
            setError(error.message);
        }
    };

    const handleAssignTechnician = async (requestId, technicianId) => {
        try {
            console.log('Assigning technician:', { requestId, technicianId });
            
            const response = await axios.post(
                `http://localhost:5000/api/admin/requests/${requestId}/assign`,
                { technician_id: technicianId },
                {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                }
            );

            console.log('Assignment response:', response.data);
            
            if (technicianId === null) {
                setSuccess('Technician unassigned successfully');
            } else {
                setSuccess(`Technician ${response.data.technician.name} assigned successfully`);
            }
            
            // Refresh the requests list
            await fetchRequests();
        } catch (error) {
            console.error('Error assigning technician:', error);
            const errorMessage = error.response?.data?.error || error.message;
            setError('Failed to assign technician: ' + errorMessage);
        }
    };

    const handleReviewStatus = async (reviewId, status) => {
        try {
            const response = await fetch(`http://localhost:5000/api/admin/reviews/${reviewId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status })
            });
            if (!response.ok) {
                throw new Error('Failed to update review status');
            }
            setSuccess('Review status updated successfully');
            fetchReviews();
        } catch (error) {
            console.error('Error updating review:', error);
            setError(error.message);
        }
    };

    const fetchTechnicianStats = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/admin/technicians/stats', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (!response.ok) {
                throw new Error('Failed to fetch technician statistics');
            }
            const data = await response.json();
            setTechnicianApplications(data);
        } catch (error) {
            console.error('Error fetching technician statistics:', error);
            setError(error.message);
        }
    };

    const handleDeleteRequest = async (requestId) => {
        if (!window.confirm('Are you sure you want to delete this request?')) {
            return;
        }

        try {
            const response = await axios.delete(
                `http://localhost:5000/api/admin/requests/${requestId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                }
            );

            setSuccess('Request deleted successfully');
            fetchRequests();
        } catch (error) {
            console.error('Error deleting request:', error);
            setError('Failed to delete request: ' + (error.response?.data?.error || error.message));
        }
    };

    useEffect(() => {
        if (activeTab === 'users') fetchUsers();
        if (activeTab === 'requests') fetchRequests();
        if (activeTab === 'reviews') fetchReviews();
        if (activeTab === 'applications') fetchTechnicianApplications();
    }, [activeTab]);

    return (
        <div className="min-h-screen bg-[#0a0a0a] py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold text-[#00ff9d] mb-8 text-center">Admin Dashboard</h1>

                {/* Success Message */}
                {success && (
                    <div className="mb-8 bg-[#00ff9d] bg-opacity-10 border border-[#00ff9d] text-[#00ff9d] px-4 py-3 rounded relative">
                        <span className="block sm:inline">{success}</span>
                    </div>
                )}

                {/* Error Message */}
                {error && (
                    <div className="mb-8 bg-red-500 bg-opacity-10 border border-red-500 text-red-500 px-4 py-3 rounded relative">
                        <span className="block sm:inline">{error}</span>
                    </div>
                )}

                {/* Navigation Tabs */}
                <div className="flex space-x-4 mb-8 justify-center">
                    <button
                        onClick={() => setActiveTab('users')}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                            activeTab === 'users'
                                ? 'bg-[#00ff9d] text-[#0a0a0a]'
                                : 'bg-[#111111] text-[#ffffff] hover:bg-[#1a1a1a]'
                        }`}
                    >
                        Users
                    </button>
                    <button
                        onClick={() => setActiveTab('requests')}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                            activeTab === 'requests'
                                ? 'bg-[#00ff9d] text-[#0a0a0a]'
                                : 'bg-[#111111] text-[#ffffff] hover:bg-[#1a1a1a]'
                        }`}
                    >
                        Requests
                    </button>
                    <button
                        onClick={() => setActiveTab('technicians')}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                            activeTab === 'technicians'
                                ? 'bg-[#00ff9d] text-[#0a0a0a]'
                                : 'bg-[#111111] text-[#ffffff] hover:bg-[#1a1a1a]'
                        }`}
                    >
                        Technician Assignments
                    </button>
                    <button
                        onClick={() => setActiveTab('applications')}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                            activeTab === 'applications'
                                ? 'bg-[#00ff9d] text-[#0a0a0a]'
                                : 'bg-[#111111] text-[#ffffff] hover:bg-[#1a1a1a]'
                        }`}
                    >
                        Applications
                    </button>
                    <button
                        onClick={() => setActiveTab('reviews')}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                            activeTab === 'reviews'
                                ? 'bg-[#00ff9d] text-[#0a0a0a]'
                                : 'bg-[#111111] text-[#ffffff] hover:bg-[#1a1a1a]'
                        }`}
                    >
                        Reviews
                    </button>
                </div>

                {/* Content Sections */}
                {activeTab === 'users' && (
                    <div className="users-section">
                        <h2>User Management</h2>
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(user => (
                                    <tr key={user.id}>
                                        <td>{user.id}</td>
                                        <td>{user.email}</td>
                                        <td>{user.role}</td>
                                        <td>
                                            <button 
                                                className="delete-button"
                                                onClick={() => handleDeleteUser(user.id)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {activeTab === 'requests' && (
                    <div className="requests-section">
                        <h2>Request Management</h2>
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Address</th>
                                    <th>Company</th>
                                    <th>Warranty</th>
                                    <th>Description</th>
                                    <th>Created At</th>
                                    <th>Admin Status</th>
                                    <th>Technician Status</th>
                                    <th>Request Status</th>
                                    <th>Assigned Technician</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {requests.map(request => (
                                    <tr key={request.id_request}>
                                        <td>{request.id_request}</td>
                                        <td>{request.name}</td>
                                        <td>{request.email}</td>
                                        <td>{request.tel}</td>
                                        <td>{request.adresse}</td>
                                        <td>{request.company || 'N/A'}</td>
                                        <td>{request.garantie}</td>
                                        <td>{request.description}</td>
                                        <td>{new Date(request.created_at).toLocaleString()}</td>
                                        <td>
                                            <select
                                                value={request.admin_status || 'pending'}
                                                onChange={(e) => handleUpdateRequestStatus(request.id_request, e.target.value)}
                                            >
                                                <option value="pending">Pending</option>
                                                <option value="approved">Approved</option>
                                                <option value="rejected">Rejected</option>
                                            </select>
                                        </td>
                                        <td>
                                            <span className={`status-badge ${request.technician_status}`}>
                                                {request.technician_status}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`status-badge ${request.request_status}`}>
                                                {request.request_status}
                                            </span>
                                        </td>
                                        <td>
                                            {request.id_technician ? (
                                                technicians.find(t => t.id_users === request.id_technician)?.name || 'Unknown'
                                            ) : (
                                                <select
                                                    onChange={(e) => handleAssignTechnician(request.id_request, e.target.value)}
                                                    value=""
                                                >
                                                    <option value="">Select Technician</option>
                                                    {technicians.map(tech => (
                                                        <option key={tech.id_users} value={tech.id_users}>
                                                            {tech.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            )}
                                        </td>
                                        <td>
                                            {request.id_technician && (
                                                <button
                                                    onClick={() => handleAssignTechnician(request.id_request, null)}
                                                    className="unassign-btn"
                                                >
                                                    Unassign
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDeleteRequest(request.id_request)}
                                                className="delete-button ml-2"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {activeTab === 'technicians' && (
                    <TechnicianAssignments />
                )}

                {activeTab === 'applications' && (
                    <div className="bg-[#111111] rounded-lg p-8 border border-[#1a1a1a] shadow-lg">
                        <h2 className="text-2xl font-bold text-[#00ff9d] mb-6 text-center">Technician Applications</h2>
                        {technicianApplications.length === 0 ? (
                            <p className="text-[#ffffff] text-center">No applications found.</p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {technicianApplications.map((application) => (
                                    <div key={application.id_technician} className="bg-[#0a0a0a] p-6 rounded-lg border border-[#1a1a1a] hover:border-[#00ff9d] transition-colors">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <h3 className="text-[#ffffff] font-semibold text-lg">{application.full_name}</h3>
                                                <p className="text-[#666666]">{application.email}</p>
                                                <p className="text-[#666666]">{application.phone}</p>
                                                <p className="text-[#666666] mt-2">Experience: {application.experience}</p>
                                                <p className="text-[#666666]">Applied: {new Date(application.applied_at).toLocaleDateString()}</p>
                                            </div>
                                            <div className="text-right">
                                                <span className={`px-3 py-1 rounded-full text-sm ${
                                                    application.status === 'accepted' ? 'bg-[#00ff9d] bg-opacity-20 text-[#00ff9d]' :
                                                    application.status === 'rejected' ? 'bg-red-500 bg-opacity-20 text-red-500' :
                                                    'bg-yellow-500 bg-opacity-20 text-yellow-500'
                                                }`}>
                                                    {application.status || 'pending'}
                                                </span>
                                            </div>
                                        </div>
                                        {(!application.status || application.status === 'pending') && (
                                            <div className="flex justify-end gap-4 mt-4">
                                                <button
                                                    onClick={() => navigate(`/admin/add-technician/${application.id_technician}`)}
                                                    className="bg-[#00ff9d] text-[#0a0a0a] px-4 py-2 rounded hover:bg-[#00cc7d] transition-colors"
                                                >
                                                    Accept
                                                </button>
                                                <button
                                                    onClick={() => handleApplicationStatus(application.id_technician, 'rejected')}
                                                    className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition-colors"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'reviews' && (
                    <div className="bg-[#111111] rounded-lg p-8 border border-[#1a1a1a] shadow-lg">
                        <h2 className="text-2xl font-bold text-[#00ff9d] mb-6 text-center">Reviews Management</h2>
                        {reviews.length === 0 ? (
                            <p className="text-[#ffffff] text-center">No reviews yet.</p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {reviews.map((review) => (
                                    <div key={review.id} className="bg-[#0a0a0a] p-6 rounded-lg border border-[#1a1a1a]">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex-1">
                                                <h3 className="text-[#ffffff] font-semibold">{review.client_name || 'Anonymous'}</h3>
                                                <p className="text-[#666666] text-sm">{new Date(review.created_at).toLocaleDateString()}</p>
                                            </div>
                                            <div className="flex items-center">
                                                <span className="text-[#00ff9d] font-bold">{review.rating}</span>
                                                <span className="text-[#666666] ml-1">/5</span>
                                            </div>
                                        </div>
                                        <p className="text-[#ffffff] mb-4">{review.comment || review.content}</p>
                                        <div className="flex justify-between items-center">
                                            <span className={`px-3 py-1 rounded-full text-sm ${
                                                review.status === 'approved' ? 'bg-[#00ff9d] bg-opacity-20 text-[#00ff9d]' :
                                                review.status === 'pending' ? 'bg-yellow-500 bg-opacity-20 text-yellow-500' :
                                                'bg-red-500 bg-opacity-20 text-red-500'
                                            }`}>
                                                {review.status || 'pending'}
                                            </span>
                                            {(!review.status || review.status === 'pending') && (
                                                <div className="flex space-x-2">
                                                    <button
                                                        onClick={() => handleReviewStatus(review.id, 'approved')}
                                                        className="bg-[#00ff9d] text-[#0a0a0a] px-3 py-1 rounded hover:bg-[#00cc7d] transition-colors"
                                                    >
                                                        Approve
                                                    </button>
                                                    <button
                                                        onClick={() => handleReviewStatus(review.id, 'rejected')}
                                                        className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-colors"
                                                    >
                                                        Reject
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Admin; 