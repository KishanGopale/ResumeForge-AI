import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiHome, FiUpload, FiUser, FiFileText, FiGrid, FiFile, FiSettings, FiLogOut } from 'react-icons/fi';
import '../styles/dashboard.css';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">ResumeAI</div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
            <FiHome /> Dashboard
          </NavLink>
          <NavLink to="/upload-resume" className={({ isActive }) => isActive ? 'active' : ''}>
            <FiUpload /> Upload Resume
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => isActive ? 'active' : ''}>
            <FiUser /> My Profile
          </NavLink>
          <NavLink to="/job-description" className={({ isActive }) => isActive ? 'active' : ''}>
            <FiFileText /> Job Description
          </NavLink>
          <NavLink to="/templates" className={({ isActive }) => isActive ? 'active' : ''}>
            <FiGrid /> Templates
          </NavLink>
          <NavLink to="/generated" className={({ isActive }) => isActive ? 'active' : ''}>
            <FiFile /> Generated Resumes
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''}>
            <FiSettings /> Settings
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar">{user?.fullName?.charAt(0) || 'U'}</div>
            <div className="user-info">
              <div className="name">{user?.fullName || 'User'}</div>
              <div className="email">{user?.email || ''}</div>
            </div>
          </div>
          <button className="btn btn-secondary" onClick={handleLogout} style={{ width: '100%' }}>
            <FiLogOut /> Logout
          </button>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
