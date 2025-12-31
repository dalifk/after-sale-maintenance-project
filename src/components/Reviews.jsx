import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Header from '../component/Header';

const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      const response = await axios.get('http://localhost/after_sale/server/reviews/list');
      setReviews(response.data);
      setLoading(false);
    } catch (err) {
      setError('Error loading reviews');
      setLoading(false);
    }
  };

  const renderStars = (rating) => {
    return [...Array(5)].map((_, index) => (
      <span key={index} className={index < rating ? 'star filled' : 'star'}>
        ★
      </span>
    ));
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <Header />
      <div className="reviews-container">
        <h1>Customer Reviews</h1>
        {error && <div className="error-message">{error}</div>}
        
        <div className="reviews-grid">
          {reviews.map((review) => (
            <div key={review.id_reviews} className="review-card">
              <div className="review-header">
                <div className="review-rating">{renderStars(review.rating)}</div>
                <div className="review-status">{review.status}</div>
              </div>
              <div className="review-content">{review.content}</div>
              <div className="review-footer">
                <div className="review-author">By: {review.email}</div>
                <div className="review-date">
                  {new Date(review.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Reviews; 