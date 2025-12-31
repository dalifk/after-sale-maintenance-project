const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2/promise'); // Using promises for async/await
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 5000;

// JWT secret key - using a more secure key
const JWT_SECRET = 'after-sale-service-secret-key-2024';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use('/uploads', express.static('uploads'));

// Add debug middleware to log all requests
app.use((req, res, next) => {
  console.log('=== Request Debug ===');
  console.log('Method:', req.method);
  console.log('Path:', req.path);
  console.log('Headers:', req.headers);
  console.log('Body:', req.body);
  next();
});

// Add this at the top of the file, after the imports
app.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json');
  next();
});

// Database connection
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1', // Changed to match your MariaDB host
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '', // Add your MariaDB root password here
  database: process.env.DB_NAME || 'pfe',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000, // 10 seconds
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

// Test database connection
pool.getConnection()
  .then(async connection => {
    console.log('Successfully connected to database');
    connection.release();
  })
  .catch(err => {
    console.error('Error connecting to the database:', err);
    console.error('Connection details:', {
      host: process.env.DB_HOST || '127.0.0.1',
      user: process.env.DB_USER || 'root',
      database: process.env.DB_NAME || 'pfe'
    });
    process.exit(1); // Exit if we can't connect to the database
  });

// Create email transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-app-specific-password'
    }
});

// Test API endpoint
app.get('/api/test', async (req, res) => {
  try {
    // Test database connection
    const [tables] = await pool.query('SHOW TABLES');
    console.log('Available tables:', tables);
    
    // Test users table
    const [users] = await pool.query('SELECT * FROM users LIMIT 1');
    console.log('Sample user:', users[0]);
    
    // Test requests table
    const [requests] = await pool.query('SELECT * FROM request LIMIT 1');
    console.log('Sample request:', requests[0]);
    
    res.json({ 
      message: "Backend connected!",
      tables: tables.map(t => Object.values(t)[0]),
      hasUsers: users.length > 0,
      hasRequests: requests.length > 0
    });
  } catch (error) {
    console.error('Test endpoint error:', error);
    res.status(500).json({ 
      error: 'Server error',
      message: error.message,
      code: error.code
    });
  }
});

// Auth endpoints
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, name, phone_number } = req.body;
    const [existingUsers] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);

    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (email, password, role, name, phone_number) VALUES (?, ?, ?, ?, ?)',
      [email, hashedPassword, 'user', name, phone_number]
    );

    res.status(201).json({ message: 'User created successfully', userId: result.insertId });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    console.log('=== Login Debug ===');
    console.log('Request body:', req.body);
    
    const { email, password } = req.body;

    if (!email || !password) {
      console.log('Missing email or password');
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // First check if the user exists
    const [users] = await pool.query(
      'SELECT id_users, email, password, role, name, phone_number FROM users WHERE email = ?',
      [email]
    );

    console.log('User query result:', users.length > 0 ? 'User found' : 'User not found');

    if (users.length === 0) {
      console.log('No user found with email:', email);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = users[0];
    console.log('Found user:', { ...user, password: '[REDACTED]' });

    // For users with plain text passwords (temporary fix)
    let validPassword = false;
    if (user.password.startsWith('$2b$')) {
      // Hashed password
      validPassword = await bcrypt.compare(password, user.password);
    } else {
      // Plain text password (temporary)
      validPassword = password === user.password;
    }

    console.log('Password validation result:', validPassword ? 'Valid' : 'Invalid');

    if (!validPassword) {
      console.log('Invalid password for user:', email);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Create token payload
    const tokenPayload = {
      id: user.id_users,
      email: user.email,
      role: user.role || 'user', // Default to 'user' if role is null
      name: user.name,
      phone_number: user.phone_number
    };

    console.log('Creating token with payload:', tokenPayload);

    // Generate JWT token
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '24h' });
    console.log('Token generated successfully');

    // Prepare user data for response (excluding password)
    const userData = {
      id: user.id_users,
      email: user.email,
      role: user.role || 'user', // Default to 'user' if role is null
      name: user.name,
      phone_number: user.phone_number
    };

    console.log('Sending response with user data:', userData);
    res.json({
      token,
      user: userData
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  try {
    console.log('=== Token Verification Debug ===');
    console.log('Headers:', req.headers);
    
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      console.log('No authorization header found');
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      console.log('No token found in authorization header');
      return res.status(401).json({ error: 'No token provided' });
    }

    console.log('Verifying token:', token);
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('Token decoded:', decoded);
    
    // Set the complete user object from the token
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
      phone_number: decoded.phone_number
    };
    
    console.log('User object set in request:', req.user);
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  try {
    console.log('=== Admin Check Debug ===');
    console.log('User from token:', req.user);
    
    if (!req.user || !req.user.id) {
      console.error('No user ID in token');
      return res.status(401).json({ error: 'No user ID provided' });
    }

    if (req.user.role?.toLowerCase() !== 'admin') {
      console.error('User is not an admin:', req.user.role);
      return res.status(403).json({ error: 'Access denied. Admin role required.' });
    }

    next();
  } catch (error) {
    console.error('Admin check error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Middleware to check if user is technician
const isTechnician = (req, res, next) => {
  try {
    console.log('=== Technician Check Debug ===');
    console.log('User from token:', req.user);
    
    if (!req.user || !req.user.id) {
      console.error('No user ID in token');
      return res.status(401).json({ error: 'No user ID provided' });
    }

    if (req.user.role?.toLowerCase() !== 'technician') {
      console.error('User is not a technician:', req.user.role);
      return res.status(403).json({ error: 'Access denied. Technician role required.' });
    }

    next();
  } catch (error) {
    console.error('Technician check error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// User: Get profile
app.get('/api/user/profile', verifyToken, async (req, res) => {
  try {
    console.log('=== User Profile Debug ===');
    console.log('User from token:', req.user);
    
    const [users] = await pool.query(
      'SELECT id_users as id, email, role, name, phone_number FROM users WHERE id_users = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = {
      ...users[0],
      role: users[0].role || 'user' // Default to 'user' if role is null
    };

    res.json(userData);
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// User: Update profile
app.put('/api/user/profile', verifyToken, async (req, res) => {
  try {
    console.log('=== Update Profile Debug ===');
    console.log('User from token:', req.user);
    console.log('Request body:', req.body);
    
    const { name, phone_number } = req.body;

    const [result] = await pool.query(
      'UPDATE users SET name = ?, phone_number = ? WHERE id_users = ?',
      [name, phone_number, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Request endpoints
app.post('/api/requests', async (req, res) => {
  try {
    const { name, tel, email, adresse, company, garantie, description } = req.body;
    
    // Validate required fields
    if (!name || !tel || !email || !adresse || !description) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const [result] = await pool.query(
      'INSERT INTO request (name, tel, email, adresse, company, garantie, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, tel, email, adresse, company, garantie, description]
    );
    
    res.status(201).json({ 
      message: 'Request created successfully', 
      requestId: result.insertId 
    });
  } catch (error) {
    console.error('Error creating request:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

app.get('/api/requests', async (req, res) => {
  try {
    const { email } = req.query;
    console.log('Fetching requests for email:', email);
    
    if (!email) {
      console.log('No email provided in query');
      return res.status(400).json({ error: 'Email is required' });
    }

    // First check if the user exists
    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    console.log('User check result:', users);

    if (users.length === 0) {
      console.log('No user found with email:', email);
      return res.status(404).json({ error: 'User not found' });
    }

    let query = `
      SELECT r.*, u.name as user_name 
      FROM request r
      LEFT JOIN users u ON r.email = u.email
      WHERE r.email = ?
      ORDER BY r.created_at DESC
    `;
    
    console.log('Executing query:', query, 'with params:', [email]);
    const [requests] = await pool.query(query, [email]);
    console.log('Requests query result:', requests);
    
    res.json(requests);
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      code: error.code
    });
  }
});

// Get approved requests
app.get('/api/requests/approved', async (req, res) => {
    try {
        const [requests] = await pool.query(`
            SELECT r.*, u.name as client_name, u.email as client_email
            FROM request r
            JOIN users u ON r.id_users = u.id_users
            WHERE r.request_status = 'approved'
            ORDER BY r.created_at DESC
        `);
        res.json(requests);
    } catch (error) {
        console.error('Error fetching approved requests:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Reviews endpoints
app.post('/api/reviews', async (req, res) => {
  try {
    const { id_users, content, rating } = req.body;
    const [result] = await pool.query(
      'INSERT INTO reviews (id_users, content, rating) VALUES (?, ?, ?)',
      [id_users, content, rating]
    );
    res.status(201).json({ message: 'Review submitted successfully', reviewId: result.insertId });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/reviews', async (req, res) => {
  try {
    const [reviews] = await pool.query(`
      SELECT r.*, u.name as user_name 
      FROM reviews r 
      JOIN users u ON r.id_users = u.id_users 
      WHERE r.status = 'approved'
      ORDER BY r.created_at DESC
    `);
    console.log('Reviews query result:', reviews);
    res.json(reviews);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin endpoints for reviews
app.put('/api/admin/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewed_by } = req.body;
    await pool.query(
      'UPDATE reviews SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, reviewed_by, id]
    );
    res.json({ message: 'Review status updated successfully' });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Stocks endpoints
app.get('/api/stocks', async (req, res) => {
  try {
    const [stocks] = await pool.query('SELECT * FROM stocks ORDER BY last_updated DESC');
    res.json(stocks);
  } catch (error) {
    console.error('Error fetching stocks:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/stocks', async (req, res) => {
  try {
    const { product_name, product_code, quantity, price, category, supplier } = req.body;
    const [result] = await pool.query(
      'INSERT INTO stocks (product_name, product_code, quantity, price, category, supplier) VALUES (?, ?, ?, ?, ?, ?)',
      [product_name, product_code, quantity, price, category, supplier]
    );
    res.status(201).json({ message: 'Stock item added successfully', stockId: result.insertId });
  } catch (error) {
    console.error('Error adding stock:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/stocks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, price } = req.body;
    await pool.query(
      'UPDATE stocks SET quantity = ?, price = ? WHERE id_stocks = ?',
      [quantity, price, id]
    );
    res.json({ message: 'Stock updated successfully' });
  } catch (error) {
    console.error('Error updating stock:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin routes
app.get('/api/admin/users', verifyToken, isAdmin, async (req, res) => {
  try {
    console.log('=== Admin Users Debug ===');
    console.log('User from token:', req.user);
    
    // First verify the database connection
    try {
      const [testConnection] = await pool.query('SELECT 1');
      console.log('Database connection test:', testConnection);
    } catch (dbError) {
      console.error('Database connection error:', dbError);
      return res.status(500).json({ 
        error: 'Database connection error',
        message: dbError.message
      });
    }

    // Get all users with proper field selection
    let users;
    try {
      [users] = await pool.query(`
        SELECT 
          id_users as id,
          email,
          COALESCE(role, 'user') as role,
          name,
          phone_number
        FROM users
        ORDER BY id_users DESC
      `);
      
      console.log('Raw users query result:', users);
      console.log(`Found ${users.length} users`);
    } catch (queryError) {
      console.error('Error executing users query:', queryError);
      return res.status(500).json({ 
        error: 'Error fetching users',
        message: queryError.message,
        sqlMessage: queryError.sqlMessage
      });
    }

    // Format the response
    const formattedUsers = users.map(user => ({
      id: user.id,
      email: user.email,
      role: user.role || 'user',
      name: user.name || '',
      phone_number: user.phone_number || ''
    }));

    console.log('Formatted users:', formattedUsers);
    res.json(formattedUsers);
  } catch (error) {
    console.error('Error in admin/users endpoint:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage,
      sqlState: error.sqlState,
      stack: error.stack
    });
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      details: process.env.NODE_ENV === 'development' ? {
        code: error.code,
        sqlMessage: error.sqlMessage,
        sqlState: error.sqlState,
        stack: error.stack
      } : undefined
    });
  }
});

// Admin: Update user role
app.put('/api/admin/users/:userId/role', verifyToken, isAdmin, async (req, res) => {
  try {
    console.log('=== Update User Role Debug ===');
    console.log('User from token:', req.user);
    console.log('Request params:', req.params);
    console.log('Request body:', req.body);
    
    const { userId } = req.params;
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({ error: 'Role is required' });
    }

    const [result] = await pool.query(
      'UPDATE users SET role = ? WHERE id_users = ?',
      [role, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User role updated successfully' });
  } catch (error) {
    console.error('Error updating user role:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Delete user
app.delete('/api/admin/users/:userId', verifyToken, isAdmin, async (req, res) => {
  try {
    console.log('=== Delete User Debug ===');
    console.log('User from token:', req.user);
    console.log('Request params:', req.params);
    
    const { userId } = req.params;

    const [result] = await pool.query(
      'DELETE FROM users WHERE id_users = ?',
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Get all requests
app.get('/api/admin/requests', verifyToken, isAdmin, async (req, res) => {
    try {
        console.log('Fetching all requests...');
        console.log('Headers:', req.headers);
        console.log('User ID from header:', req.headers['user-id']);
        
        // First, let's check if the table exists
        const [tables] = await pool.query('SHOW TABLES LIKE "request"');
        console.log('Available tables:', tables);

        if (tables.length === 0) {
            console.log('Request table not found');
            return res.status(500).json({ error: 'Request table does not exist' });
        }

        // Get the table structure
        const [columns] = await pool.query('DESCRIBE request');
        console.log('Table structure:', columns);

        // Now fetch the requests
        const [requests] = await pool.query('SELECT * FROM request ORDER BY created_at DESC');
        console.log('Requests fetched:', requests);
        res.json(requests);
    } catch (error) {
        console.error('Error fetching requests:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: error.message,
            code: error.code
        });
    }
});

// Admin: Get all reviews
app.get('/api/admin/reviews', verifyToken, isAdmin, async (req, res) => {
    try {
        const [reviews] = await pool.query(`
            SELECT 
                r.*,
                u.name as client_name,
                r.content as comment,
                COALESCE(r.status, 'pending') as status
            FROM reviews r 
            JOIN users u ON r.id_users = u.id_users 
            ORDER BY r.created_at DESC
        `);
        res.json(reviews);
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Admin: Update request status
app.put('/api/admin/requests/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const requestId = req.params.id;
        const { status } = req.body;
        
        // First check if the request exists
        const [requests] = await pool.query('SELECT * FROM request WHERE id_request = ?', [requestId]);
        
        if (requests.length === 0) {
            return res.status(404).json({ error: 'Request not found' });
        }

        // Update the request status
        await pool.query(
            'UPDATE request SET admin_status = ? WHERE id_request = ?',
            [status, requestId]
        );
        
        res.json({ message: 'Request status updated successfully' });
    } catch (error) {
        console.error('Error updating request status:', error);
        res.status(500).json({ error: 'Internal server error: ' + error.message });
    }
});

// Admin: Delete request
app.delete('/api/admin/requests/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const requestId = req.params.id;
        // First check if the request exists
        const [requests] = await pool.query('SELECT * FROM request WHERE id_request = ?', [requestId]);
        if (requests.length === 0) {
            return res.status(404).json({ error: 'Request not found' });
        }
        // Delete the request
        const [result] = await pool.query('DELETE FROM request WHERE id_request = ?', [requestId]);
        if (result.affectedRows === 0) {
            return res.status(500).json({ error: 'Failed to delete request' });
        }
        res.json({ message: 'Request deleted successfully' });
    } catch (error) {
        console.error('Error deleting request:', error);
        res.status(500).json({ error: 'Internal server error', message: error.message });
    }
});

// Technician application endpoint
app.post('/api/technician/apply', async (req, res) => {
  try {
    console.log('Received technician application request:', req.body);
    const { full_name, email, phone, experience } = req.body;
    
    if (!full_name || !email || !phone || !experience) {
      console.log('Missing required fields:', { full_name, email, phone, experience });
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if email already exists
    console.log('Checking for existing application with email:', email);
    const [existingApplications] = await pool.query(
      'SELECT * FROM technician_applications WHERE email = ?',
      [email]
    );

    if (existingApplications.length > 0) {
      console.log('Found existing application for email:', email);
      return res.status(400).json({ error: 'An application with this email already exists' });
    }

    // Insert new application
    console.log('Inserting new application for:', email);
    const [result] = await pool.query(
      'INSERT INTO technician_applications (full_name, email, phone, experience) VALUES (?, ?, ?, ?)',
      [full_name, email, phone, experience]
    );

    console.log('Application inserted successfully with ID:', result.insertId);
    res.status(201).json({ 
      message: 'Application submitted successfully',
      applicationId: result.insertId 
    });
  } catch (error) {
    console.error('Error submitting technician application:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage,
      sqlState: error.sqlState
    });
    res.status(500).json({ 
      error: 'Error submitting application',
      details: error.message 
    });
  }
});

// Admin: Get all technician applications
app.get('/api/admin/technician-applications', verifyToken, isAdmin, async (req, res) => {
    try {
        const [applications] = await pool.query(`
            SELECT * FROM technician_applications 
            ORDER BY applied_at DESC
        `);
        res.json(applications);
    } catch (error) {
        console.error('Error fetching technician applications:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Admin: Get single technician application
app.get('/api/admin/technician-applications/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const [applications] = await pool.query(
            'SELECT * FROM technician_applications WHERE id_technician = ?',
            [req.params.id]
        );

        if (applications.length === 0) {
            return res.status(404).json({ error: 'Application not found' });
        }

        res.json(applications[0]);
    } catch (error) {
        console.error('Error fetching technician application:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Admin: Update technician application status
app.put('/api/admin/technician-applications/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        const applicationId = req.params.id;

        console.log('Updating technician application:', {
            applicationId,
            status,
            userId: req.headers['user-id']
        });

        // First check if the application exists
        const [applications] = await pool.query(
            'SELECT * FROM technician_applications WHERE id_technician = ?',
            [applicationId]
        );

        if (applications.length === 0) {
            console.log('Application not found:', applicationId);
            return res.status(404).json({ error: 'Application not found' });
        }

        // Update the application status
        const [result] = await pool.query(
            'UPDATE technician_applications SET status = ? WHERE id_technician = ?',
            ['accepted', applicationId]
        );

        if (result.affectedRows === 0) {
            console.log('No rows affected during update');
            return res.status(400).json({ error: 'Failed to update application status' });
        }

        console.log('Application updated successfully:', {
            applicationId,
            status,
            affectedRows: result.affectedRows
        });

        res.json({ 
            message: 'Application status updated successfully',
            applicationId,
            status
        });
    } catch (error) {
        console.error('Error updating technician application:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Technician routes
app.get('/api/technician/requests', verifyToken, isTechnician, async (req, res) => {
  try {
    console.log('=== Technician Requests Debug ===');
    console.log('User from token:', req.user);
    console.log('User ID:', req.user.id);
    
    // First verify the user is a technician
    const [users] = await pool.query(
      'SELECT * FROM users WHERE id_users = ? AND role = "technician"',
      [req.user.id]
    );

    if (users.length === 0) {
      console.log('User not found or not a technician:', req.user.id);
      return res.status(403).json({ error: 'User is not a technician' });
    }

    console.log('Fetching requests for technician:', req.user.id);
    
    // First check if there are any requests assigned to this technician
    const [checkRequests] = await pool.query(
      'SELECT COUNT(*) as count FROM request WHERE id_technician = ?',
      [req.user.id]
    );
    
    console.log('Number of requests found:', checkRequests[0].count);
    
    if (checkRequests[0].count === 0) {
      console.log('No requests found for technician:', req.user.id);
      return res.json([]);
    }
    
    // If there are requests, fetch them with client details
    const [requests] = await pool.query(`
      SELECT 
        r.*,
        u.name as client_name,
        u.email as client_email,
        u.phone_number as client_phone
      FROM request r
      LEFT JOIN users u ON r.id_users = u.id_users
      WHERE r.id_technician = ?
      ORDER BY r.created_at DESC
    `, [req.user.id]);
    
    console.log(`Found ${requests.length} requests for technician ${req.user.id}`);
    console.log('Requests:', requests);
    
    res.json(requests);
  } catch (error) {
    console.error('Error fetching technician requests:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Technician: Update request status
app.put('/api/technician/requests/:requestId/status', verifyToken, isTechnician, async (req, res) => {
  try {
    console.log('=== Update Request Status Debug ===');
    console.log('User from token:', req.user);
    console.log('Request params:', req.params);
    console.log('Request body:', req.body);
    
    const { requestId } = req.params;
    const { status, price } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    // If completing the request and price is provided, update both status and price
    if (status === 'completed' && price) {
      const [result] = await pool.query(
        'UPDATE request SET request_status = ?, technician_status = ?, price = ? WHERE id_request = ? AND id_technician = ?',
        [status, status, price, requestId, req.user.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Request not found or not assigned to this technician' });
      }
    } else {
      const [result] = await pool.query(
        'UPDATE request SET request_status = ?, technician_status = ? WHERE id_request = ? AND id_technician = ?',
        [status, status, requestId, req.user.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Request not found or not assigned to this technician' });
      }
    }

    res.json({ message: 'Request status updated successfully' });
  } catch (error) {
    console.error('Error updating request status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Get all technicians
app.get('/api/admin/technicians', verifyToken, isAdmin, async (req, res) => {
    try {
        console.log('Fetching all technicians...');
        const [technicians] = await pool.query(
            'SELECT id_users, name, email, phone_number FROM users WHERE role = ?',
            ['technician']
        );
        console.log('Found technicians:', technicians);
        res.json(technicians);
    } catch (error) {
        console.error('Error fetching technicians:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Admin: Assign technician to request
app.post('/api/admin/requests/:requestId/assign', verifyToken, isAdmin, async (req, res) => {
  try {
    console.log('=== Assign Technician Debug ===');
    console.log('Request ID:', req.params.requestId);
    console.log('Request body:', req.body);
    
    const { technician_id } = req.body;
    const requestId = req.params.requestId;

    // If technician_id is null, unassign the technician
    if (technician_id === null) {
      const [result] = await pool.query(
        'UPDATE request SET id_technician = NULL, request_status = "pending" WHERE id_request = ?',
        [requestId]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Request not found' });
      }

      return res.json({ message: 'Technician unassigned successfully' });
    }

    // First verify the technician exists and is a technician
    const [technicians] = await pool.query(
      'SELECT id_users, name FROM users WHERE id_users = ? AND role = "technician"',
      [technician_id]
    );

    if (technicians.length === 0) {
      console.log('Technician not found or not valid:', technician_id);
      return res.status(404).json({ error: 'Technician not found or not a valid technician' });
    }

    // Check if the request exists
    const [requests] = await pool.query(
      'SELECT id_request FROM request WHERE id_request = ?',
      [requestId]
    );

    if (requests.length === 0) {
      console.log('Request not found:', requestId);
      return res.status(404).json({ error: 'Request not found' });
    }

    // Update the request with technician ID
    const [result] = await pool.query(
      'UPDATE request SET id_technician = ?, request_status = "in_progress", technician_status = "pending" WHERE id_request = ?',
      [technician_id, requestId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Failed to update request' });
    }

    console.log('Technician assigned successfully:', {
      requestId,
      technicianId: technician_id,
      technicianName: technicians[0].name
    });

    res.json({ 
      message: 'Technician assigned successfully',
      technician: {
        id: technicians[0].id_users,
        name: technicians[0].name
      }
    });
  } catch (error) {
    console.error('Error assigning technician:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Get all technicians with their assigned requests
app.get('/api/admin/technicians/assignments', verifyToken, isAdmin, async (req, res) => {
  try {
    console.log('=== Get Technician Assignments Debug ===');
    
    // Get all technicians with their assigned requests
    const [technicians] = await pool.query(`
      SELECT 
        u.id_users as technician_id,
        u.name as technician_name,
        u.email as technician_email,
        u.phone_number as technician_phone,
        COUNT(r.id_request) as total_requests,
        SUM(CASE WHEN r.request_status = 'completed' THEN 1 ELSE 0 END) as completed_requests,
        SUM(CASE WHEN r.request_status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_requests,
        SUM(CASE WHEN r.request_status = 'pending' THEN 1 ELSE 0 END) as pending_requests
      FROM users u
      LEFT JOIN request r ON u.id_users = r.id_technician
      WHERE u.role = 'technician'
      GROUP BY u.id_users, u.name, u.email, u.phone_number
    `);

    // Get detailed requests for each technician
    const techniciansWithRequests = await Promise.all(technicians.map(async (tech) => {
      const [requests] = await pool.query(`
        SELECT 
          r.id_request,
          r.description,
          r.request_status as status,
          r.created_at,
          r.price,
          r.payment_status,
          u.name as client_name,
          u.email as client_email
        FROM request r
        LEFT JOIN users u ON r.id_users = u.id_users
        WHERE r.id_technician = ?
        ORDER BY r.created_at DESC
      `, [tech.technician_id]);

      return {
        ...tech,
        requests
      };
    }));

    res.json(techniciansWithRequests);
  } catch (error) {
    console.error('Error fetching technician assignments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Technician: Respond to assigned request
app.put('/api/technician/requests/:id/respond', verifyToken, isTechnician, async (req, res) => {
    try {
        const requestId = req.params.id;
        const { response } = req.body;
        
        if (!['accepted', 'rejected'].includes(response)) {
            return res.status(400).json({ error: 'Invalid response. Must be either "accepted" or "rejected"' });
        }

        // Check if the request is assigned to this technician
        const [requests] = await pool.query(
            'SELECT * FROM request WHERE id_request = ? AND id_technician = ?',
            [requestId, req.user.id]
        );
        
        if (requests.length === 0) {
            return res.status(404).json({ error: 'Request not found or not assigned to you' });
        }

        // Update the technician's response
        await pool.query(
            'UPDATE request SET technician_response = ?, technician_response_date = CURRENT_TIMESTAMP WHERE id_request = ?',
            [response, requestId]
        );
        
        res.json({ message: 'Response recorded successfully' });
    } catch (error) {
        console.error('Error recording technician response:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Admin: Add technician from application
app.post('/api/admin/add-technician', verifyToken, isAdmin, async (req, res) => {
    try {
        const { applicationId, password } = req.body;
        console.log('Adding technician:', { applicationId, password });

        // First get the application details
        const [applications] = await pool.query(
            'SELECT * FROM technician_applications WHERE id_technician = ?',
            [applicationId]
        );

        if (applications.length === 0) {
            console.log('Application not found:', applicationId);
            return res.status(404).json({ error: 'Application not found' });
        }

        const application = applications[0];

        // Check if email already exists in users table
        const [existingUsers] = await pool.query(
            'SELECT * FROM users WHERE email = ?',
            [application.email]
        );

        if (existingUsers.length > 0) {
            console.log('Email already exists:', application.email);
            return res.status(400).json({ error: 'A user with this email already exists' });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Start a transaction
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            // Insert the new technician
            const [result] = await connection.query(
                'INSERT INTO users (email, password, role, name, phone_number) VALUES (?, ?, ?, ?, ?)',
                [application.email, hashedPassword, 'technician', application.full_name, application.phone]
            );

            // Update the application status
            await connection.query(
                'UPDATE technician_applications SET status = ? WHERE id_technician = ?',
                ['accepted', applicationId]
            );

            // Try to send email to the technician
            try {
                const mailOptions = {
                    from: process.env.EMAIL_USER || 'your-email@gmail.com',
                    to: application.email,
                    subject: 'Your Technician Account Has Been Created',
                    html: `
                        <h1>Welcome to the Technician Team!</h1>
                        <p>Your technician account has been created successfully.</p>
                        <p>You can now log in with:</p>
                        <ul>
                            <li>Email: ${application.email}</li>
                            <li>Password: ${password}</li>
                        </ul>
                        <p>Please change your password after your first login.</p>
                    `
                };

                await transporter.sendMail(mailOptions);
                console.log('Welcome email sent successfully');
            } catch (emailError) {
                console.error('Error sending welcome email:', emailError);
                // Don't throw the error, just log it and continue
            }

            // Commit the transaction
            await connection.commit();
            console.log('Technician added successfully:', result.insertId);

            res.json({ 
                message: 'Technician added successfully',
                technicianId: result.insertId,
                emailSent: true
            });
        } catch (error) {
            // Rollback in case of error
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error adding technician:', error);
        res.status(500).json({ 
            error: 'Error adding technician',
            message: error.message
        });
    }
});

// Create payment
app.post('/api/payments', verifyToken, async (req, res) => {
    try {
        console.log('=== Create Payment Debug ===');
        console.log('User from token:', req.user);
        console.log('Request body:', req.body);
        
        const { request_id, amount, payment_method } = req.body;

        if (!request_id || !amount || !payment_method) {
            console.error('Missing required fields:', { request_id, amount, payment_method });
            return res.status(400).json({ 
                error: 'Missing required fields',
                message: 'Request ID, amount, and payment method are required'
            });
        }

        // Verify the request exists and get technician_id
        const [requests] = await pool.query(
            'SELECT r.*, r.id_technician as technician_id FROM request r WHERE r.id_request = ?',
            [request_id]
        );

        if (requests.length === 0) {
            console.error('Request not found:', request_id);
            return res.status(404).json({ error: 'Request not found' });
        }

        const request = requests[0];
        console.log('Found request:', request);

        // Verify the request belongs to the user
        if (request.email !== req.user.email) {
            console.error('Request does not belong to user:', {
                requestEmail: request.email,
                userEmail: req.user.email
            });
            return res.status(403).json({ 
                error: 'Unauthorized',
                message: 'This request does not belong to you'
            });
        }

        // Verify the request is completed and not already paid
        if (request.technician_status !== 'completed') {
            console.error('Request not completed:', request.technician_status);
            return res.status(400).json({ 
                error: 'Invalid request status',
                message: 'The request must be completed before payment'
            });
        }

        if (request.payment_status === 'paid') {
            console.error('Request already paid');
            return res.status(400).json({ 
                error: 'Invalid payment status',
                message: 'This request has already been paid'
            });
        }

        // Start a transaction
        await pool.query('START TRANSACTION');

        try {
            // Create payment record
            const [result] = await pool.query(
                'INSERT INTO payments (request_id, amount, technician_id, status, payment_method) VALUES (?, ?, ?, ?, ?)',
                [
                    request_id,
                    amount,
                    request.technician_id, // Use the technician_id from the joined query
                    'completed', // Since it's cash payment, mark as completed
                    payment_method
                ]
            );

            // Update request payment status
            await pool.query(
                'UPDATE request SET payment_status = ? WHERE id_request = ?',
                ['paid', request_id]
            );

            // Commit the transaction
            await pool.query('COMMIT');

            console.log('Payment created successfully:', result.insertId);
            res.json({
                message: 'Payment created successfully',
                payment_id: result.insertId
            });
        } catch (error) {
            // Rollback in case of error
            await pool.query('ROLLBACK');
            console.error('Error in payment transaction:', error);
            throw error;
        }
    } catch (error) {
        console.error('Error creating payment:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Get payment status
app.get('/api/payments/:paymentId', verifyToken, async (req, res) => {
  try {
    const { paymentId } = req.params;
    const userData = JSON.parse(req.headers['user-id']);

    const [payments] = await pool.query(
      `SELECT p.*, r.id_users as user_id 
       FROM payments p 
       JOIN request r ON p.request_id = r.id_request 
       WHERE p.id_payment = ? AND r.id_users = ?`,
      [paymentId, userData]
    );

    if (payments.length === 0) {
      return res.status(404).json({
        error: 'Payment not found',
        message: 'The payment does not exist or does not belong to you'
      });
    }

    res.json(payments[0]);
  } catch (error) {
    console.error('Error fetching payment:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Admin: Get technician statistics
app.get('/api/admin/technicians/stats', verifyToken, isAdmin, async (req, res) => {
    try {
        console.log('=== Get Technician Statistics Debug ===');
        
        // Get all technicians with their request statistics
        const [technicians] = await pool.query(`
            SELECT 
                u.id_users,
                u.name,
                u.email,
                u.phone_number,
                COUNT(r.id_request) as total_requests,
                SUM(CASE WHEN r.request_status = 'completed' THEN 1 ELSE 0 END) as completed_requests,
                SUM(CASE WHEN r.request_status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_requests,
                SUM(CASE WHEN r.request_status = 'pending' THEN 1 ELSE 0 END) as pending_requests
            FROM users u
            LEFT JOIN request r ON u.id_users = r.id_technician
            WHERE u.role = 'technician'
            GROUP BY u.id_users, u.name, u.email, u.phone_number
        `);

        res.json(technicians);
    } catch (error) {
        console.error('Error fetching technician statistics:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Root route
app.get('/', (req, res) => {
    res.json({ message: 'After-sale service API is running' });
});

// Start server
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});