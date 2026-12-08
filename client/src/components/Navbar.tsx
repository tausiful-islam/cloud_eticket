import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../services/auth';

export default function Navbar() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" aria-label="Seatly home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="30" height="30">
              <rect width="32" height="32" rx="8" fill="currentColor" />
              <path d="M9 12h14v3a2 2 0 0 0 0 4v3H9v-3a2 2 0 0 0 0-4z" fill="#fff" />
            </svg>
          </span>
          <span className="brand-name">Seatly</span>
        </Link>

        <nav className="nav-links" aria-label="Main">
          <NavLink to="/" end>Events</NavLink>
          {user && <NavLink to="/reservations">My Reservations</NavLink>}
        </nav>

        <div className="nav-user">
          {loading ? null : user ? (
            <>
              <span className="avatar" aria-hidden="true">{user.displayName.charAt(0)}</span>
              <span className="nav-username">{user.displayName}</span>
              <button className="btn btn-ghost btn-sm" onClick={handleSignOut}>Sign out</button>
            </>
          ) : (
            <Link to="/signin" className="btn btn-primary btn-sm">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
