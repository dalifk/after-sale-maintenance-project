import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { stockService } from '../services/api';
import PaymentForm from '../components/PaymentForm';
import './TechnicianDashboard.css';

const TechnicianDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('requests');
  const [newStock, setNewStock] = useState({
    product_name: '',
    product_code: '',
    quantity: '',
    price: '',
    category: '',
    supplier: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      
      console.log('Checking auth:', { token, user });
      
      if (!token || !user.id) {
        console.log('No auth data found, redirecting to login');
        navigate('/log_in');
        return false;
      }

      if (user.role?.toLowerCase() !== 'technician') {
        console.log('User is not a technician, redirecting to login');
        navigate('/log_in');
        return false;
      }

      return true;
    };

    if (checkAuth()) {
      fetchRequests();
      fetchStocks();
    }
  }, [navigate]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      console.log('=== Fetching Requests Debug ===');
      console.log('User ID:', user.id);
      console.log('User Role:', user.role);

      if (!token || !user.id) {
        console.error('Missing authentication:', { token: !!token, userId: !!user.id });
        setError('Authentication information not found. Please log in again.');
        setLoading(false);
        return;
      }

      console.log('Making request to server...');
      const response = await axios.get(
        `http://localhost:5000/api/technician/requests`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      console.log('Server response:', response.data);
      
      if (Array.isArray(response.data)) {
        console.log(`Received ${response.data.length} requests`);
        setRequests(response.data);
        setError('');
      } else {
        console.error('Invalid response format:', response.data);
        setError('Received invalid data format from server');
        setRequests([]);
      }
    } catch (error) {
      console.error('=== Error in fetchRequests ===');
      console.error('Error object:', error);
      
      if (error.response) {
        console.error('Error response:', {
          status: error.response.status,
          data: error.response.data,
          headers: error.response.headers
        });
        
        if (error.response.status === 401 || error.response.status === 403) {
          setError('Your session has expired. Please log in again.');
          navigate('/log_in');
        } else if (error.response.status === 500) {
          setError('Server error. Please try again later or contact support.');
          console.error('Server error details:', error.response.data);
        } else {
          setError(`Error: ${error.response.data.error || error.response.data.message || error.response.statusText}`);
        }
      } else if (error.request) {
        console.error('No response received:', error.request);
        setError('No response from server. Please check if the server is running.');
      } else {
        console.error('Error setting up request:', error.message);
        setError(`Error: ${error.message}`);
      }
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStocks = async () => {
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      if (!token || !user.id) {
        setError('Authentication information not found. Please log in again.');
        return;
      }

      const response = await axios.get('http://localhost:5000/api/stocks', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setStocks(response.data);
      setError('');
    } catch (err) {
      console.error('Error fetching stocks:', err);
      if (err.response) {
        setError(`Error: ${err.response.data.error || err.response.statusText}`);
      } else if (err.request) {
        setError('No response from server. Please check if the server is running.');
      } else {
        setError(`Error: ${err.message}`);
      }
    }
  };

  const handleAddStock = async (e) => {
    e.preventDefault();
    try {
      await stockService.addStock(newStock);
      setSuccess('Stock item added successfully');
      setNewStock({
        product_name: '',
        product_code: '',
        quantity: '',
        price: '',
        category: '',
        supplier: ''
      });
      fetchStocks();
    } catch (err) {
      setError('Error adding stock item');
      console.error('Error:', err);
    }
  };

  const handleUpdateStock = async (stockId, newQuantity, newPrice) => {
    try {
      await stockService.updateStock(stockId, { quantity: newQuantity, price: newPrice });
      setSuccess('Stock updated successfully');
      fetchStocks();
    } catch (err) {
      setError('Error updating stock');
      console.error('Error:', err);
    }
  };

  const handleResponse = async (requestId, response) => {
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      if (!token || !user.id) {
        setError('Authentication information not found. Please log in again.');
        return;
      }

      await axios.put(
        `http://localhost:5000/api/technician/requests/${requestId}/respond`,
        { response },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      // Refresh the requests list
      fetchRequests();
      setError('');
    } catch (error) {
      console.error('Error responding to request:', error);
      if (error.response) {
        setError(`Error: ${error.response.data.message || error.response.statusText}`);
      } else if (error.request) {
        setError('No response from server. Please check if the server is running.');
      } else {
        setError(`Error: ${error.message}`);
      }
    }
  };

  const handleStatusChange = async (requestId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      if (!token || !user.id) {
        setError('Authentication information not found. Please log in again.');
        return;
      }

      // If status is being changed to completed, prompt for price
      if (newStatus === 'completed') {
        const price = window.prompt('Please enter the service price:');
        if (price === null) {
          // User cancelled the prompt
          return;
        }
        const parsedPrice = parseFloat(price);
        if (isNaN(parsedPrice) || parsedPrice <= 0) {
          setError('Please enter a valid price');
          return;
        }

        await axios.put(
          `http://localhost:5000/api/technician/requests/${requestId}/status`,
          { status: newStatus, price: parsedPrice },
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );
      } else {
        await axios.put(
          `http://localhost:5000/api/technician/requests/${requestId}/status`,
          { status: newStatus },
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );
      }

      // Refresh the requests list
      fetchRequests();
      setError('');
    } catch (error) {
      console.error('Error changing request status:', error);
      if (error.response) {
        setError(`Error: ${error.response.data.error || error.response.statusText}`);
      } else if (error.request) {
        setError('No response from server. Please check if the server is running.');
      } else {
        setError(`Error: ${error.message}`);
      }
    }
  };

  const handlePayment = async (requestId) => {
    const request = requests.find(r => r.id_request === requestId);
    if (!request) {
      setError('Request not found');
      return;
    }

    if (!request.price) {
      setError('No price set for this request');
      return;
    }

    // Show payment method selection dialog
    const paymentMethod = window.prompt(
      `Select payment method for request #${requestId} (Price: $${request.price}):\n\n` +
      '1. Credit Card\n' +
      '2. Debit Card\n' +
      '3. Bank Transfer\n' +
      '4. Cash\n\n' +
      'Enter the number of your choice:'
    );

    if (!paymentMethod) {
      return; // User cancelled
    }

    // Map the selection to payment method
    const methodMap = {
      '1': 'credit_card',
      '2': 'debit_card',
      '3': 'bank_transfer',
      '4': 'cash'
    };

    const selectedMethod = methodMap[paymentMethod];
    if (!selectedMethod) {
      setError('Invalid payment method selected');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      if (!token || !user.id) {
        setError('Authentication information not found. Please log in again.');
        return;
      }

      const response = await axios.post(
        `http://localhost:5000/api/payments`,
        { 
          request_id: requestId,
          amount: request.price,
          technician_id: user.id,
          payment_method: selectedMethod
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setSuccess('Payment request sent successfully');
      fetchRequests();
    } catch (error) {
      console.error('Error sending payment request:', error);
      if (error.response) {
        setError(`Error: ${error.response.data.message || error.response.statusText}`);
      } else if (error.request) {
        setError('No response from server. Please check if the server is running.');
      } else {
        setError(`Error: ${error.message}`);
      }
    }
  };

  const filteredStocks = stocks
    .filter(stock => {
      const matchesSearch = 
        stock.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stock.product_code.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !filterCategory || stock.category === filterCategory;
      const matchesSupplier = !filterSupplier || stock.supplier === filterSupplier;
      return matchesSearch && matchesCategory && matchesSupplier;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'name':
          comparison = a.product_name.localeCompare(b.product_name);
          break;
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'quantity':
          comparison = a.quantity - b.quantity;
          break;
        default:
          comparison = 0;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const categories = [...new Set(stocks.map(stock => stock.category))];
  const suppliers = [...new Set(stocks.map(stock => stock.supplier))];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-2 border-[#00bcd4] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-[#00ff9d] mb-8 text-center">Technician Dashboard</h1>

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

        {/* Toggle Buttons */}
        <div className="flex space-x-4 mb-8 justify-center">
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
            onClick={() => setActiveTab('stock')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'stock'
                ? 'bg-[#00ff9d] text-[#0a0a0a]'
                : 'bg-[#111111] text-[#ffffff] hover:bg-[#1a1a1a]'
            }`}
          >
            Stock
          </button>
        </div>

        {activeTab === 'requests' ? (
          <div className="requests-section">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {requests.map((request) => (
                <div key={request.id_request} className="request-card">
                  <div className="request-header">
                    <h3 className="text-lg font-semibold text-[#ffffff]">Request #{request.id_request}</h3>
                    <span className={`status-badge ${request.technician_status}`}>
                      {request.technician_status}
                    </span>
                  </div>
                  
                  <div className="request-details">
                    <p className="text-[#ffffff] mb-2">{request.description}</p>
                    <div className="text-[#666666] text-sm">
                      <p className="text-[#00ff9d] font-medium mb-2">👤 {request.name}</p>
                      <p>🏠 {request.adresse}</p>
                      <p>📞 {request.tel}</p>
                      <p>📧 {request.email}</p>
                      {request.company && <p>🏢 {request.company}</p>}
                    </div>
                  </div>

                  <div className="request-actions mt-4">
                    <div className="relative">
                      <select
                        value={request.technician_status}
                        onChange={(e) => handleStatusChange(request.id_request, e.target.value)}
                        className={`w-full bg-[#1a1a1a] text-[#ffffff] p-3 rounded-lg border-2 transition-all duration-300
                          ${request.technician_status === 'pending' ? 'border-yellow-500' : 
                            request.technician_status === 'in_progress' ? 'border-blue-500' : 
                            'border-[#00ff9d]'} 
                          hover:border-opacity-80 focus:outline-none focus:ring-2 focus:ring-opacity-50
                          ${request.technician_status === 'pending' ? 'focus:ring-yellow-500' : 
                            request.technician_status === 'in_progress' ? 'focus:ring-blue-500' : 
                            'focus:ring-[#00ff9d]'}`}
                      >
                        <option value="pending" className="bg-[#1a1a1a] text-yellow-500">Pending</option>
                        <option value="in_progress" className="bg-[#1a1a1a] text-blue-500">In Progress</option>
                        <option value="completed" className="bg-[#1a1a1a] text-[#00ff9d]">Completed</option>
                      </select>
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                        <svg className="w-5 h-5 text-[#666666]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                    {request.technician_status === 'completed' && request.price && (
                      <div className="mt-2 text-right">
                        <span className="text-[#00ff9d] font-medium">Price: ${request.price}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="stock-management animate-fade-in">
            <div className="form-container">
              <h3 className="section-header">
                <span className="section-header-icon">📦</span>
                Add New Stock Item
              </h3>
              <form onSubmit={handleAddStock} className="form-grid">
                <div className="input-group">
                  <label className="input-label">Product Name</label>
                  <input
                    type="text"
                    placeholder="Enter product name"
                    value={newStock.product_name}
                    onChange={(e) => setNewStock({...newStock, product_name: e.target.value})}
                    className="input-field"
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Product Code</label>
                  <input
                    type="text"
                    placeholder="Enter product code"
                    value={newStock.product_code}
                    onChange={(e) => setNewStock({...newStock, product_code: e.target.value})}
                    className="input-field"
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Quantity</label>
                  <input
                    type="number"
                    placeholder="Enter quantity"
                    value={newStock.quantity}
                    onChange={(e) => setNewStock({...newStock, quantity: e.target.value})}
                    className="input-field"
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Price</label>
                  <div className="price-input-container">
                    <input
                      type="number"
                      placeholder="Enter price"
                      value={newStock.price}
                      onChange={(e) => setNewStock({...newStock, price: e.target.value})}
                      className="input-field price-input"
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label className="input-label">Category</label>
                  <input
                    type="text"
                    placeholder="Enter category"
                    value={newStock.category}
                    onChange={(e) => setNewStock({...newStock, category: e.target.value})}
                    className="input-field"
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Supplier</label>
                  <input
                    type="text"
                    placeholder="Enter supplier"
                    value={newStock.supplier}
                    onChange={(e) => setNewStock({...newStock, supplier: e.target.value})}
                    className="input-field"
                    required
                  />
                </div>
                <button type="submit" className="submit-button">
                  <span>Add Stock Item</span>
                  <span>+</span>
                </button>
              </form>
            </div>

            <div className="form-container">
              <h3 className="section-header">
                <span className="section-header-icon">📊</span>
                Current Stock
              </h3>
              
              <div className="search-filter-section">
                <div className="search-container col-span-full mb-4">
                  <label className="input-label">Search</label>
                  <span className="search-icon">🔍</span>
                  <input
                    type="text"
                    placeholder="Search by name or code..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="input-field search-input"
                  />
                </div>
                <div className="select-container">
                  <label className="input-label">Category</label>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="input-field select-field"
                  >
                    <option value="">All Categories</option>
                    {categories.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                  <span className="select-arrow">▼</span>
                </div>
                <div className="select-container">
                  <label className="input-label">Supplier</label>
                  <select
                    value={filterSupplier}
                    onChange={(e) => setFilterSupplier(e.target.value)}
                    className="input-field select-field"
                  >
                    <option value="">All Suppliers</option>
                    {suppliers.map(supplier => (
                      <option key={supplier} value={supplier}>{supplier}</option>
                    ))}
                  </select>
                  <span className="select-arrow">▼</span>
                </div>
                <div className="flex gap-4">
                  <div className="select-container flex-1">
                    <label className="input-label">Sort By</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="input-field select-field"
                    >
                      <option value="name">Sort by Name</option>
                      <option value="price">Sort by Price</option>
                      <option value="quantity">Sort by Quantity</option>
                    </select>
                    <span className="select-arrow">▼</span>
                  </div>
                  <button
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    className="sort-button"
                  >
                    {sortOrder === 'asc' ? '↑' : '↓'}
                  </button>
                </div>
              </div>

              <div className="stock-grid">
                {filteredStocks.map((stock) => (
                  <div key={stock.id} className="stock-card">
                    <h4 className="stock-title">{stock.product_name}</h4>
                    <div className="stock-info">
                      <p className="stock-info-item">
                        <span className="stock-info-icon">🔑</span>
                        Code: {stock.product_code}
                      </p>
                      <p className="stock-info-item">
                        <span className="stock-info-icon">🏷️</span>
                        Category: {stock.category}
                      </p>
                      <p className="stock-info-item">
                        <span className="stock-info-icon">🏢</span>
                        Supplier: {stock.supplier}
                      </p>
                    </div>
                    <div className="stock-actions">
                      <div>
                        <p className="stock-price">${stock.price}</p>
                        <p className="stock-quantity">Quantity: {stock.quantity}</p>
                      </div>
                      <div className="stock-inputs">
                        <div className="price-input-container">
                          <input
                            type="number"
                            placeholder="New Qty"
                            className="stock-input"
                            onChange={(e) => handleUpdateStock(stock.id, e.target.value, stock.price)}
                          />
                        </div>
                        <div className="price-input-container">
                          <input
                            type="number"
                            placeholder="New Price"
                            className="stock-input"
                            onChange={(e) => handleUpdateStock(stock.id, stock.quantity, e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TechnicianDashboard; 