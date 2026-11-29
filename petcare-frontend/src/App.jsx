import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PacientesPage from './pages/PacientesPage';
import AgendamientoPage from './pages/AgendamientoPage';
import ClinicaPage from './pages/ClinicaPage';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="container py-5 text-center text-muted">Verificando sesión...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.rol)) {
    return <Navigate to="/pacientes" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
          <Route
            path="/pacientes"
            element={
              <ProtectedRoute>
                <PacientesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agendamiento"
            element={
              <ProtectedRoute>
                <AgendamientoPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/clinica"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'veterinario', 'tutor']}>
                <ClinicaPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/pacientes" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
