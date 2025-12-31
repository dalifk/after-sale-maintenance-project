// Home.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import PaymentForm from '../components/PaymentForm';

function Home() {
  const [reviews, setReviews] = useState([]);
  const [newReview, setNewReview] = useState({ content: '', rating: 5 });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userRequests, setUserRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  useEffect(() => {
    fetchReviews();
    fetchUserRequests();
  }, []);

  const fetchReviews = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/reviews');
      console.log('Reviews response:', response.data);
      setReviews(response.data);
    } catch (err) {
      console.error('Error loading reviews:', err);
      setError('Error loading reviews');
    }
  };

  const fetchUserRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      if (!token || !user.id_users) {
        return;
      }

      const response = await axios.get(`http://localhost:5000/api/requests?email=${user.email}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setUserRequests(response.data);
    } catch (err) {
      console.error('Error loading user requests:', err);
      setError('Error loading your requests');
    }
  };

  const handlePayment = async (requestId) => {
    const request = userRequests.find(r => r.id_request === requestId);
    if (!request) {
      setError('Request not found');
      return;
    }

    if (!request.price) {
      setError('No price set for this request');
      return;
    }

    setSelectedRequest(request);
    setShowPaymentForm(true);
  };

  const handlePaymentSubmit = async (paymentMethod) => {
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      if (!token || !user.id_users) {
        setError('Authentication information not found. Please log in again.');
        return;
      }

      const response = await axios.post(
        `http://localhost:5000/api/payments`,
        { 
          request_id: selectedRequest.id_request,
          amount: selectedRequest.price,
          user_id: user.id_users,
          payment_method: paymentMethod
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'User-ID': user.id_users.toString()
          }
        }
      );

      setSuccess('Payment processed successfully');
      setShowPaymentForm(false);
      setSelectedRequest(null);
      fetchUserRequests();
    } catch (error) {
      console.error('Error processing payment:', error);
      if (error.response) {
        setError(`Error: ${error.response.data.message || error.response.statusText}`);
      } else if (error.request) {
        setError('No response from server. Please check if the server is running.');
      } else {
        setError(`Error: ${error.message}`);
      }
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (!user || !user.id) {
        setError('Please log in to submit a review');
        return;
      }

      await axios.post('http://localhost:5000/api/reviews', {
        id_users: user.id,
        content: newReview.content,
        rating: newReview.rating
      });

      setSuccess('Review submitted successfully! It will be visible after approval.');
      setNewReview({ content: '', rating: 5 });
      fetchReviews();
    } catch (err) {
      setError('Error submitting review');
    }
  };

  const renderStars = (rating) => {
    return [...Array(5)].map((_, index) => (
      <span key={index} className={index < rating ? 'text-yellow-400' : 'text-gray-400'}>
        ★
      </span>
    ));
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="hero py-20 px-4 text-center">
        <h1 className="text-4xl md:text-5xl font-bold mb-4 text-[#00ff9d]">Streamline Your After-Sales Maintenance with Maintonova</h1>
        <p className="text-xl mb-8 text-gray-300">Efficient, Reliable, and Customer-Centric Solutions</p>
        <Link to="/Get_started">
          <button className="bg-[#00ff9d] text-[#0a0a0a] px-8 py-3 rounded-md font-medium hover:bg-[#00cc7d] transition-colors">
            Get Started
          </button>
        </Link>
      </div>
      <div className="features max-w-7xl mx-auto px-4 py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="feature bg-[#111111] p-6 rounded-lg border border-[#1a1a1a]">
          <img src="./images/real time tracking app.jpg" className='movable-image w-full h-48 object-cover rounded-md mb-4' alt="Real-Time Tracking" />
          <h3 className="text-xl font-semibold mb-2 text-[#00ff9d]">Real-Time Tracking</h3>
          <p className="text-gray-300">Monitor maintenance requests in real-time.</p>
        </div>
        <div className="feature bg-[#111111] p-6 rounded-lg border border-[#1a1a1a]">
          <img src="./images/automate-push-notifications.png" className='movable-image w-full h-48 object-cover rounded-md mb-4' alt="Automated Notifications" />
          <h3 className="text-xl font-semibold mb-2 text-[#00ff9d]">Automated Notifications</h3>
          <p className="text-gray-300">Get alerts for updates and deadlines.</p>
        </div>
        <div className="feature bg-[#111111] p-6 rounded-lg border border-[#1a1a1a]">
          <img src="./images/istockphoto-864811534-612x612.jpg" className='movable-image w-full h-48 object-cover rounded-md mb-4' alt="Customer Portal" />
          <h3 className="text-xl font-semibold mb-2 text-[#00ff9d]">Customer Portal</h3>
          <p className="text-gray-300">Empower customers with self-service options.</p>
        </div>
      </div>
      <div className="how-it-works max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12 text-[#00ff9d]">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="step bg-[#111111] p-6 rounded-lg border border-[#1a1a1a] text-center">
            <span className="inline-block w-12 h-12 bg-[#00ff9d] text-[#0a0a0a] rounded-full flex items-center justify-center text-xl font-bold mb-4">1</span>
            <h3 className="text-xl font-semibold mb-2 text-[#00ff9d]">Submit a Request</h3>
            <p className="text-gray-300">Customers submit maintenance requests through the portal.</p>
          </div>
          <div className="step bg-[#111111] p-6 rounded-lg border border-[#1a1a1a] text-center">
            <span className="inline-block w-12 h-12 bg-[#00ff9d] text-[#0a0a0a] rounded-full flex items-center justify-center text-xl font-bold mb-4">2</span>
            <h3 className="text-xl font-semibold mb-2 text-[#00ff9d]">Assign a Technician</h3>
            <p className="text-gray-300">Our system assigns the best technician for the job.</p>
          </div>
          <div className="step bg-[#111111] p-6 rounded-lg border border-[#1a1a1a] text-center">
            <span className="inline-block w-12 h-12 bg-[#00ff9d] text-[#0a0a0a] rounded-full flex items-center justify-center text-xl font-bold mb-4">3</span>
            <h3 className="text-xl font-semibold mb-2 text-[#00ff9d]">Track Progress</h3>
            <p className="text-gray-300">Customers can track the status of their requests in real-time.</p>
          </div>
        </div>
      </div>
      <div className="testimonials max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12 text-[#00ff9d]">What Our Customers Say</h2>
        
        {/* Review Form */}
        <div className="review-form max-w-2xl mx-auto mb-12">
          <h3>Share Your Experience</h3>
          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}
          <form onSubmit={handleSubmitReview}>
            <div className="mb-4">
              <label>Rating</label>
              <div className="star-rating">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setNewReview({ ...newReview, rating })}
                    className={`${newReview.rating >= rating ? 'text-yellow-400' : 'text-gray-400'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-4">
              <label>Your Review</label>
              <textarea
                value={newReview.content}
                onChange={(e) => setNewReview({ ...newReview, content: e.target.value })}
                required
              />
            </div>
            <button 
              type="submit"
              className="bg-[#00ff9d] text-[#0a0a0a] px-8 py-3 rounded-md font-medium hover:bg-[#00cc7d] transition-colors w-full mt-4"
            >
              Submit Review
            </button>
          </form>
        </div>

        {/* Reviews Display */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {reviews.map((review) => (
            <div key={review.id} className="review-card">
              <div className="stars">{renderStars(review.rating)}</div>
              <div className="content">{review.content}</div>
              <div className="author">- {review.user_name}</div>
              <div className="date">
                {new Date(review.created_at).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="cta max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-3xl font-bold mb-8 text-[#00ff9d]">Become a Technician</h2>
        <Link to="/technicien">
          <button className="bg-[#00ff9d] text-[#0a0a0a] px-8 py-3 rounded-md font-medium hover:bg-[#00cc7d] transition-colors">
            Apply Now
          </button>
        </Link>
      </div>

      {/* User Requests Section */}
      <div className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold mb-8 text-[#00ff9d]">Your Service Requests</h2>
        <div className="grid grid-cols-1 gap-6">
          {userRequests.map((request) => (
            <div key={request.id_request} className="bg-[#111111] p-6 rounded-lg border border-[#1a1a1a]">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-[#00ff9d]">
                    {request.service_type}
                  </h3>
                  <p className="text-gray-300 mb-2">{request.description}</p>
                  <p className="text-gray-400">Status: {request.status}</p>
                  {request.technician_status === 'completed' && request.price && (
                    <p className="text-gray-400">Price: ${request.price}</p>
                  )}
                </div>
                {request.technician_status === 'completed' && request.price && (
                  <button
                    onClick={() => handlePayment(request.id_request)}
                    className="bg-[#00ff9d] text-[#0a0a0a] px-4 py-2 rounded-md hover:bg-[#00cc7d] transition-colors"
                  >
                    Pay Now
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showPaymentForm && selectedRequest && (
        <PaymentForm
          request={selectedRequest}
          onClose={() => {
            setShowPaymentForm(false);
            setSelectedRequest(null);
          }}
          onSubmit={handlePaymentSubmit}
        />
      )}
    </div>
  );
}

export default Home;