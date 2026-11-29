import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const canSeeClinica = ['administrador', 'veterinario', 'tutor'].includes(user.rol);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm mb-4">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          <i className="bi bi-heart-pulse-fill me-2"></i>PetCare Cloud
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNav"
          aria-label="Alternar navegación"
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="mainNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className="nav-link" to="/pacientes">
                Pacientes y Tutores
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/agendamiento">
                Agendamiento
              </NavLink>
            </li>
            {canSeeClinica && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/clinica">
                  Fichas Clínicas y S3
                </NavLink>
              </li>
            )}
          </ul>
          <div className="d-flex align-items-center gap-3 text-white">
            <span className="small">
              <i className="bi bi-person-circle me-1"></i>
              <strong>{user.username}</strong>{' '}
              <span className="badge bg-light text-primary text-uppercase">{user.rol}</span>
            </span>
            <button type="button" className="btn btn-outline-light btn-sm" onClick={handleLogout}>
              Salir
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
