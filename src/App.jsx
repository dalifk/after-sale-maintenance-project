import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home'; // Import your Home component
import About from './pages/About'; // Import your About component
import Get_started from './pages/Get_started'; // Import your GetStarted component
import Log_in from './pages/Log_in'; // Import your Log_in component
import Signup from './components/Signup'; // Import the Signup component
import Profile from './pages/Profile';
import axios from 'axios'; // Import axios for backend API calls
import { useEffect, useState } from 'react'; // Import React hooks
import Admin from './pages/Admin';
import Technicien from './pages/Technicien';
import AddTechnician from './pages/AddTechnician';
import Footer from './component/Footer';
import Header from './component/Header';
import TechnicianDashboard from './pages/TechnicianDashboard';

// Protected Route component with role check
const ProtectedRoute = ({ children, requiredRole }) => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  console.log('Protected Route Check:', {
    hasToken: !!token,
    userData: user,
    requiredRole,
    userRole: user.role
  });

  if (!token || !user.id) {
    console.log('No auth data found, redirecting to login');
    return <Navigate to="/log_in" replace />;
  }

  if (requiredRole && user.role?.toLowerCase() !== requiredRole.toLowerCase()) {
    console.log(`User role ${user.role} does not match required role ${requiredRole}`);
    return <Navigate to="/profile" replace />;
  }

  return children;
};

function App() {
  const [backendMessage, setBackendMessage] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check authentication status on mount and when localStorage changes
  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      setIsAuthenticated(!!token && !!user.id);
    };

    // Check immediately
    checkAuth();

    // Listen for storage changes
    window.addEventListener('storage', checkAuth);
    return () => window.removeEventListener('storage', checkAuth);
  }, []);

  // Fetch data from the backend when the app loads
  useEffect(() => {
    axios.get('http://localhost:5000')
      .then((response) => {
        setBackendMessage(response.data);
      })
      .catch((error) => {
        console.error('Error fetching data from the backend:', error);
      });
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Header isAuthenticated={isAuthenticated} setIsAuthenticated={setIsAuthenticated} />
        <main className="flex-grow">
          <Routes>
            <Route index element={<Home backendMessage={backendMessage} isAuthenticated={isAuthenticated} />} />
            <Route path="/home" element={<Home backendMessage={backendMessage} isAuthenticated={isAuthenticated} />} />
            <Route path="/about" element={<About />} />
            <Route path="/get_started" element={
              <ProtectedRoute>
                <Get_started />
              </ProtectedRoute>
            } />
            <Route path="/log_in" element={<Log_in setIsAuthenticated={setIsAuthenticated} />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile setIsAuthenticated={setIsAuthenticated} />
              </ProtectedRoute>
            } />
            <Route path="/admin" element={
              <ProtectedRoute requiredRole="admin">
                <Admin />
              </ProtectedRoute>
            } />
            <Route path="/technician" element={
              <ProtectedRoute requiredRole="technician">
                <TechnicianDashboard />
              </ProtectedRoute>
            } />
            <Route path="/technicien" element={<Technicien />} />
            <Route path="/admin/add-technician/:applicationId" element={
              <ProtectedRoute requiredRole="admin">
                <AddTechnician />
              </ProtectedRoute>
            } />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;