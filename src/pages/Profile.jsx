import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import PaymentForm from '../components/PaymentForm';

const Profile = () => {
  const [userData, setUserData] = useState(null);
  const [userRequests, setUserRequests] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    console.log('Token from localStorage:', token);
    
    if (!token) {
      console.log('No token found, redirecting to login');
      navigate('/log_in');
      return;
    }

    // Fetch user data
    const fetchUserData = async () => {
      try {
        console.log('=== Profile Component Debug ===');
        const token = localStorage.getItem('token');
        console.log('Token from localStorage:', token);
        
        if (!token) {
          console.error('No token found');
          setError('Authentication required. Please log in.');
          navigate('/log_in');
          return;
        }
        
        // Decode token to verify its contents
        const tokenParts = token.split('.');
        const payload = JSON.parse(atob(tokenParts[1]));
        console.log('Decoded token payload:', payload);
        
        console.log('Fetching user profile...');
        const response = await axios.get('http://localhost:5000/api/user/profile', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        console.log('Raw response:', response);
        console.log('Response data:', response.data);
        console.log('Response status:', response.status);
        console.log('Response headers:', response.headers);
        
        if (!response.data) {
          console.error('No user data received');
          setError('No user data received');
          return;
        }

        // Validate required fields
        const requiredFields = ['id', 'email', 'role', 'name', 'phone_number'];
        const missingFields = requiredFields.filter(field => !response.data[field]);
        
        if (missingFields.length > 0) {
          console.error('Missing required fields:', missingFields);
          setError('Invalid user data received from server');
          return;
        }
        
        setUserData(response.data);
        console.log('User data set to state:', response.data);
        
        // After getting user data, fetch their requests
        console.log('Fetching requests for email:', response.data.email);
        const requestsResponse = await axios.get(`http://localhost:5000/api/requests?email=${response.data.email}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        console.log('Raw requests response:', requestsResponse);
        console.log('Requests data:', requestsResponse.data);
        
        if (!requestsResponse.data) {
          console.error('No requests data received');
          setError('No requests data received');
          return;
        }
        
        // Log each request's details
        requestsResponse.data.forEach((request, index) => {
          console.log(`Request ${index + 1} details:`, {
            id: request.id_request,
            status: request.technician_status,
            price: request.price,
            payment_status: request.payment_status,
            description: request.description
          });
        });
        
        setUserRequests(requestsResponse.data);
        console.log('Requests set to state:', requestsResponse.data);
      } catch (error) {
        console.error('Error details:', {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
          headers: error.response?.headers
        });
        
        if (error.response?.status === 401) {
          console.log('Unauthorized, redirecting to login');
          localStorage.removeItem('token');
          navigate('/log_in');
        } else {
          setError(error.response?.data?.error || 'Error loading profile data');
        }
      }
    };

    fetchUserData();
  }, [navigate]);

  const handlePayment = async (requestId) => {
    try {
      console.log('handlePayment called for requestId:', requestId);
      const request = userRequests.find(r => r.id_request === requestId);
      console.log('Found request:', request);
      
      if (!request) {
        console.error('Request not found');
        setError('Request not found');
        return;
      }

      if (!request.price) {
        console.error('No price set for request');
        setError('No price set for this request');
        return;
      }

      if (request.technician_status !== 'completed') {
        console.error('Request not completed');
        setError('The technician must complete the work before payment');
        return;
      }

      console.log('Setting selected request and showing payment form');
      setSelectedRequest(request);
      setShowPaymentForm(true);
    } catch (error) {
      console.error('Error preparing payment:', error);
      setError('Error preparing payment. Please try again.');
    }
  };

  const handlePaymentSubmit = async (paymentMethod) => {
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('Authentication information not found. Please log in again.');
        return;
      }

      console.log('Submitting payment:', {
        request_id: selectedRequest.id_request,
        amount: selectedRequest.price,
        payment_method: paymentMethod
      });

      const response = await axios.post(
        'http://localhost:5000/api/payments',
        { 
          request_id: selectedRequest.id_request,
          amount: selectedRequest.price,
          payment_method: paymentMethod
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      console.log('Payment response:', response.data);

      if (response.data.payment_id) {
        setSuccess('Payment processed successfully');
        setShowPaymentForm(false);
        setSelectedRequest(null);
        // Refresh the user data
        const userData = await axios.get('http://localhost:5000/api/user/profile', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        setUserData(userData.data);
        
        // Refresh the requests
        const requestsResponse = await axios.get(`http://localhost:5000/api/requests?email=${userData.data.email}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        setUserRequests(requestsResponse.data);
      } else {
        setError('Payment processing failed. Please try again.');
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      if (error.response) {
        console.error('Error response:', error.response.data);
        setError(`Error: ${error.response.data.message || error.response.statusText}`);
      } else if (error.request) {
        console.error('No response received:', error.request);
        setError('No response from server. Please check if the server is running.');
      } else {
        console.error('Error details:', error.message);
        setError(`Error: ${error.message}`);
      }
    }
  };

  // Add console log for render
  console.log('Profile render state:', {
    userData,
    userRequests,
    error,
    success
  });

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="bg-[#111111] p-8 rounded-lg border border-[#1a1a1a] max-w-md w-full">
          <h2 className="text-2xl font-bold text-[#ff3333] mb-4 text-center">Error</h2>
          <p className="text-[#ffffff] text-center mb-4">{error}</p>
          <button
            onClick={() => {
              localStorage.removeItem('token');
              navigate('/log_in');
            }}
            className="w-full bg-[#ff3333] text-white py-2 px-4 rounded hover:bg-[#cc0000] transition-colors"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  if (!userData) {
    console.log('No user data, showing loading spinner');
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]">
        <div className="w-16 h-16 border-2 border-[#00ff9d] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  console.log('Rendering profile with data:', userData);

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Success Message */}
        {success && (
          <div className="mb-8 bg-[#00ff9d] bg-opacity-10 border border-[#00ff9d] text-[#00ff9d] px-4 py-3 rounded relative">
            <span className="block sm:inline">{success}</span>
          </div>
        )}

        {/* Profile Information */}
        <div className="bg-[#111111] rounded-lg p-8 mb-8 border border-[#1a1a1a] shadow-lg transform hover:scale-[1.02] transition-transform duration-300">
          <h1 className="text-3xl font-bold text-[#00ff9d] mb-8 text-center">Profile Information</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <div className="bg-[#0a0a0a] p-6 rounded-lg border border-[#1a1a1a] hover:border-[#00ff9d] transition-colors duration-300">
              <p className="text-sm font-medium text-[#666666] mb-2">Name</p>
              <p className="text-xl text-[#ffffff] font-semibold">{userData.name}</p>
            </div>
            <div className="bg-[#0a0a0a] p-6 rounded-lg border border-[#1a1a1a] hover:border-[#00ff9d] transition-colors duration-300">
              <p className="text-sm font-medium text-[#666666] mb-2">Phone Number</p>
              <p className="text-xl text-[#ffffff] font-semibold">{userData.phone_number}</p>
            </div>
            <div className="bg-[#0a0a0a] p-6 rounded-lg border border-[#1a1a1a] hover:border-[#00ff9d] transition-colors duration-300">
              <p className="text-sm font-medium text-[#666666] mb-2">Email</p>
              <p className="text-xl text-[#ffffff] font-semibold">{userData.email}</p>
            </div>
          </div>
        </div>

        {/* Service Requests */}
        <div className="bg-[#111111] rounded-lg p-8 border border-[#1a1a1a] shadow-lg">
          <h2 className="text-2xl font-bold text-[#00ff9d] mb-6 text-center">Service Requests</h2>
          {userRequests.length === 0 ? (
            <p className="text-[#ffffff] text-center">No service requests found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left border-b border-[#1a1a1a]">
                    <th className="pb-4 text-[#666666] font-medium">Date</th>
                    <th className="pb-4 text-[#666666] font-medium">Description</th>
                    <th className="pb-4 text-[#666666] font-medium">Status</th>
                    <th className="pb-4 text-[#666666] font-medium">Price</th>
                    <th className="pb-4 text-[#666666] font-medium">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a1a1a]">
                  {userRequests.map((request) => {
                    // Log the conditions for payment button visibility
                    console.log('Payment button conditions for request:', request.id_request, {
                      isCompleted: request.technician_status === 'completed',
                      hasPrice: Boolean(request.price),
                      notPaid: request.payment_status !== 'paid',
                      shouldShowButton: request.technician_status === 'completed' && request.price && request.payment_status !== 'paid'
                    });
                    
                    return (
                      <tr key={request.id_request} className="hover:bg-[#0a0a0a] transition-colors duration-300">
                        <td className="py-4 text-[#ffffff]">
                          {new Date(request.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-4 text-[#ffffff] max-w-md">
                          <div className="space-y-2">
                            <p>{request.description}</p>
                            <div className="text-sm text-[#666666]">
                              <p>🏠 {request.adresse}</p>
                              <p>📞 {request.tel}</p>
                              {request.company && <p>🏢 {request.company}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="py-4">
                          <div className="flex flex-col gap-2">
                            {/* Debug information */}
                            <div className="text-xs text-gray-500">
                              Debug: Status={request.technician_status}, Price={request.price}, Payment={request.payment_status}
                            </div>
                            <span className={`px-3 py-1 rounded-full text-sm ${
                              request.technician_status === 'completed' ? 'bg-[#00ff9d] bg-opacity-20 text-[#00ff9d]' :
                              request.technician_status === 'in_progress' ? 'bg-blue-500 bg-opacity-20 text-blue-500' :
                              'bg-yellow-500 bg-opacity-20 text-yellow-500'
                            }`}>
                              {request.technician_status || 'pending'}
                            </span>
                            {request.technician_status === 'completed' && request.price && request.payment_status !== 'paid' ? (
                              <button
                                onClick={() => handlePayment(request.id_request)}
                                className="bg-[#00ff9d] text-[#0a0a0a] px-4 py-2 rounded hover:bg-[#00cc7d] transition-colors"
                              >
                                Pay Now
                              </button>
                            ) : request.payment_status === 'paid' ? (
                              <span className="text-[#00ff9d]">Paid</span>
                            ) : (
                              <span className="text-[#666666]">-</span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 text-[#00ff9d] font-semibold">
                          {request.price ? `DT ${request.price}` : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Payment Form Modal */}
      {showPaymentForm && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-[#111111] rounded-lg p-8 max-w-md w-full border border-[#1a1a1a] shadow-lg">
            <h3 className="text-2xl font-bold text-[#00ff9d] mb-6 text-center">Payment Details</h3>
            <PaymentForm
              amount={selectedRequest.price}
              onSubmit={handlePaymentSubmit}
              onCancel={() => {
                setShowPaymentForm(false);
                setSelectedRequest(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile; 