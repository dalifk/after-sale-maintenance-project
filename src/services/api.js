import axios from 'axios';

// Create an axios instance with default config
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    console.log('=== Request Interceptor ===');
    console.log('Token present:', !!token);
    console.log('Request URL:', config.url);
    
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
      console.log('Added Authorization header');
    } else {
      console.log('No token found in localStorage');
    }
    
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Add a response interceptor for better error handling
api.interceptors.response.use(
  (response) => {
    console.log('=== Response Interceptor ===');
    console.log('Response status:', response.status);
    console.log('Response data:', response.data);
    return response;
  },
  (error) => {
    console.error('=== API Error ===', {
      status: error.response?.status,
      data: error.response?.data,
      config: error.config
    });

    // Only redirect to login for authentication errors
    if (error.response?.status === 401) {
      console.log('Authentication error, clearing storage and redirecting');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/log_in';
    }

    return Promise.reject(error);
  }
);

// Auth services
export const authService = {
  login: async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  },

  signup: async (email, password, name, phone_number) => {
    try {
      const response = await api.post('/auth/signup', { email, password, name, phone_number });
      return response.data;
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};

// Request services
export const requestService = {
  createRequest: async (requestData) => {
    try {
      const response = await api.post('/requests', requestData);
      return response.data;
    } catch (error) {
      console.error('Create request error:', error);
      throw error;
    }
  },

  getAllRequests: async () => {
    try {
      const response = await api.get('/requests');
      return response.data;
    } catch (error) {
      console.error('Get requests error:', error);
      throw error;
    }
  },
};

// Technician services
export const technicianService = {
  getAssignedRequests: async () => {
    try {
      const response = await api.get('/technician/requests');
      return response.data;
    } catch (error) {
      console.error('Get assigned requests error:', error);
      throw error;
    }
  },

  updateRequestStatus: async (requestId, status) => {
    try {
      const response = await api.put(`/technician/requests/${requestId}`, { status });
      return response.data;
    } catch (error) {
      console.error('Update request status error:', error);
      throw error;
    }
  },

  respondToRequest: async (requestId, response) => {
    try {
      const response = await api.put(`/technician/requests/${requestId}/respond`, { response });
      return response.data;
    } catch (error) {
      console.error('Respond to request error:', error);
      throw error;
    }
  }
};

// Review services
export const reviewService = {
  createReview: async (reviewData) => {
    const response = await api.post('/reviews', reviewData);
    return response.data;
  },

  getAllReviews: async () => {
    const response = await api.get('/reviews');
    return response.data;
  },

  updateReviewStatus: async (reviewId, status, reviewedBy) => {
    const response = await api.put(`/admin/reviews/${reviewId}`, { status, reviewed_by: reviewedBy });
    return response.data;
  },
};

// Stock services
export const stockService = {
  getAllStocks: async () => {
    const response = await api.get('/stocks');
    return response.data;
  },

  addStock: async (stockData) => {
    const response = await api.post('/stocks', stockData);
    return response.data;
  },

  updateStock: async (stockId, stockData) => {
    const response = await api.put(`/stocks/${stockId}`, stockData);
    return response.data;
  },
};

// Admin services
export const adminService = {
  getAllUsers: async () => {
    const response = await api.get('/admin/users');
    return response.data;
  },

  deleteUser: async (userId) => {
    const response = await api.delete(`/admin/users/${userId}`);
    return response.data;
  },

  getAllRequests: async () => {
    const response = await api.get('/admin/requests');
    return response.data;
  },

  updateRequestStatus: async (requestId, status) => {
    const response = await api.put(`/admin/requests/${requestId}`, { status });
    return response.data;
  },
};

export default api; 