import React, { useState } from 'react';
import './PaymentForm.css';

const PaymentForm = ({ amount, onSubmit, onCancel }) => {
  const [paymentMethod, setPaymentMethod] = useState('');
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsProcessing(true);

    if (!paymentMethod) {
      setError('Please select a payment method');
      setIsProcessing(false);
      return;
    }

    try {
      switch (paymentMethod) {
        case 'stripe':
          // TODO: Integrate with Stripe
          setError('Credit card payments are not yet available. Please choose another payment method.');
          break;

        case 'paypal':
          // TODO: Integrate with PayPal
          setError('PayPal payments are not yet available. Please choose another payment method.');
          break;

        case 'bank_transfer':
          // Show bank details and reference number
          const referenceNumber = `REF-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          setError(`Please transfer $${amount} to:\nBank: Example Bank\nAccount: 1234567890\nReference: ${referenceNumber}\n\nAfter transfer, please contact support with your reference number.`);
          break;

        case 'cash':
          // Show confirmation for cash payment
          setShowConfirmation(true);
          break;

        default:
          setError('Invalid payment method');
      }
    } catch (error) {
      console.error('Payment error:', error);
      setError('Payment failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmCashPayment = async () => {
    setIsProcessing(true);
    try {
      await onSubmit('cash');
    } catch (error) {
      console.error('Payment error:', error);
      setError('Payment failed. Please try again.');
      setShowConfirmation(false);
    } finally {
      setIsProcessing(false);
    }
  };

  if (showConfirmation) {
    return (
      <div className="payment-form-overlay">
        <div className="payment-form">
          <h2>Confirm Cash Payment</h2>
          <div className="confirmation-message">
            <p>You are about to mark this payment as completed in cash.</p>
            <p>Amount to be paid: <strong>${amount}</strong></p>
            <p>Please ensure you have received the cash payment before confirming.</p>
          </div>
          
          {error && (
            <div className="error" style={{ whiteSpace: 'pre-line' }}>
              {error}
            </div>
          )}

          <div className="form-actions">
            <button 
              type="button" 
              className="submit-btn"
              onClick={handleConfirmCashPayment}
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : 'Confirm Cash Payment'}
            </button>
            <button 
              type="button" 
              className="cancel-btn" 
              onClick={() => setShowConfirmation(false)}
              disabled={isProcessing}
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="payment-form-overlay">
      <div className="payment-form">
        <h2>Payment Details</h2>
        <p className="amount">Amount: ${amount}</p>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Payment Method</label>
            <select 
              value={paymentMethod} 
              onChange={(e) => setPaymentMethod(e.target.value)}
              required
              disabled={isProcessing}
            >
              <option value="">Select Payment Method</option>
              <option value="stripe">Credit Card (Stripe)</option>
              <option value="paypal">PayPal</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cash">Cash</option>
            </select>
          </div>

          {error && (
            <div className="error" style={{ whiteSpace: 'pre-line' }}>
              {error}
            </div>
          )}

          <div className="form-actions">
            <button 
              type="submit" 
              className="submit-btn"
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : `Pay $${amount}`}
            </button>
            <button 
              type="button" 
              className="cancel-btn" 
              onClick={onCancel}
              disabled={isProcessing}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentForm; 