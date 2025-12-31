import { Link, useNavigate } from 'react-router-dom';
import { FiLogIn, FiUser, FiLogOut, FiSettings, FiTool, FiMenu, FiX } from "react-icons/fi";
import { useState } from 'react';

function Header({ isAuthenticated, setIsAuthenticated }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    navigate('/log_in');
    setIsMobileMenuOpen(false); // Close mobile menu after logout
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <header className="header">
      <div className="logo">
        <Link to="/" onClick={closeMobileMenu}>Maintonova</Link>
      </div>
      
      {/* Mobile hamburger button */}
      <button 
        className="mobile-menu-toggle"
        onClick={toggleMobileMenu}
        aria-label="Toggle mobile menu"
      >
        {isMobileMenuOpen ? <FiX /> : <FiMenu />}
      </button>

      {/* Desktop Navigation */}
      <nav className="desktop-nav">
        <ul className="nav-links">
          <li><Link to="/" onClick={closeMobileMenu}>Home</Link></li>
          <li><Link to="/about" onClick={closeMobileMenu}>About</Link></li>
          {isAuthenticated ? (
            <>
              {user.role === 'admin' && (
                <li>
                  <Link to="/admin" onClick={closeMobileMenu}>
                    <div className="flex items-center space-x-2">
                      <FiSettings className="text-xl" />
                      <span>Admin</span>
                    </div>
                  </Link>
                </li>
              )}
              {user.role === 'technician' && (
                <li>
                  <Link to="/technician" onClick={closeMobileMenu}>
                    <div className="flex items-center space-x-2">
                      <FiTool className="text-xl" />
                      <span>Dashboard</span>
                    </div>
                  </Link>
                </li>
              )}
              <li>
                <Link to="/profile" onClick={closeMobileMenu}>
                  <div className="flex items-center space-x-2">
                    <FiUser className="text-xl" />
                    <span>Profile</span>
                  </div>
                </Link>
              </li>
              <li>
                <a onClick={handleLogout} className="cursor-pointer">
                  <div className="flex items-center space-x-2">
                    <FiLogOut className="text-xl" />
                    <span>Logout</span>
                  </div>
                </a>
              </li>
            </>
          ) : (
            <li>
              <Link to="/log_in" onClick={closeMobileMenu}>
                <div className="flex items-center space-x-2">
                  <FiLogIn className="text-xl" />
                  <span>Login</span>
                </div>
              </Link>
            </li>
          )}
        </ul>
      </nav>

      {/* Mobile Navigation Dropdown */}
      <div className={`mobile-nav-dropdown ${isMobileMenuOpen ? 'active' : ''}`}>
        <ul className="mobile-nav-links">
          <li><Link to="/" onClick={closeMobileMenu}>Home</Link></li>
          <li><Link to="/about" onClick={closeMobileMenu}>About</Link></li>
          {isAuthenticated ? (
            <>
              {user.role === 'admin' && (
                <li>
                  <Link to="/admin" onClick={closeMobileMenu}>
                    <div className="flex items-center space-x-2">
                      <FiSettings className="text-xl" />
                      <span>Admin</span>
                    </div>
                  </Link>
                </li>
              )}
              {user.role === 'technician' && (
                <li>
                  <Link to="/technician" onClick={closeMobileMenu}>
                    <div className="flex items-center space-x-2">
                      <FiTool className="text-xl" />
                      <span>Dashboard</span>
                    </div>
                  </Link>
                </li>
              )}
              <li>
                <Link to="/profile" onClick={closeMobileMenu}>
                  <div className="flex items-center space-x-2">
                    <FiUser className="text-xl" />
                    <span>Profile</span>
                  </div>
                </Link>
              </li>
              <li>
                <a onClick={handleLogout} className="cursor-pointer">
                  <div className="flex items-center space-x-2">
                    <FiLogOut className="text-xl" />
                    <span>Logout</span>
                  </div>
                </a>
              </li>
            </>
          ) : (
            <li>
              <Link to="/log_in" onClick={closeMobileMenu}>
                <div className="flex items-center space-x-2">
                  <FiLogIn className="text-xl" />
                  <span>Login</span>
                </div>
              </Link>
            </li>
          )}
        </ul>
      </div>
    </header>
  );
}

export default Header;