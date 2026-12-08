import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  const homePath = !token
    ? '/'
    : role === 'doctor'
    ? '/doctor'
    : '/my-appointments';

  return (
    <nav className="navbar">
      <Link to={homePath} className="navbar-brand">
        MediSlot
      </Link>

      <div className="navbar-links">
        {!token ? (
          <Link to="/">Login</Link>
        ) : (
          <>
            {role === 'doctor' ? (
              <Link to="/doctor">Doctor Panel</Link>
            ) : (
              <>
                <Link to="/book">Book Appointment</Link>
                <Link to="/my-appointments">My Appointments</Link>
              </>
            )}
            <span className="muted">
              {user?.name} ({role})
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
