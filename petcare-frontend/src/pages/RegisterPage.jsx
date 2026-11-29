import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { formatApiError } from '../api/client';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    password: '',
    password_confirm: '',
    nombre: '',
    apellidos: '',
    email: '',
    rut: '',
    telefono: '',
    acepta_recordatorios: true,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/api/usuarios/registro/', form);
      navigate('/login');
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-md-7">
          <div className="card shadow-sm border-0">
            <div className="card-body p-4">
              <h4 className="fw-bold text-primary mb-3">Registro de Tutor</h4>
              {error && <div className="alert alert-danger py-2 small">{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label htmlFor="regNombre" className="form-label">Nombre</label>
                    <input id="regNombre" name="nombre" className="form-control" value={form.nombre} onChange={handleChange} required />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="regApellidos" className="form-label">Apellidos</label>
                    <input id="regApellidos" name="apellidos" className="form-control" value={form.apellidos} onChange={handleChange} required />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="regRut" className="form-label">RUT (ej. 12345678-9)</label>
                    <input id="regRut" name="rut" className="form-control" value={form.rut} onChange={handleChange} required />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="regTel" className="form-label">Teléfono</label>
                    <input id="regTel" name="telefono" className="form-control" value={form.telefono} onChange={handleChange} required />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="regUser" className="form-label">Nombre de usuario</label>
                    <input id="regUser" name="username" className="form-control" value={form.username} onChange={handleChange} required />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="regEmail" className="form-label">Correo electrónico</label>
                    <input id="regEmail" type="email" name="email" className="form-control" value={form.email} onChange={handleChange} required />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="regPass" className="form-label">Contraseña</label>
                    <input id="regPass" type="password" name="password" className="form-control" value={form.password} onChange={handleChange} required />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="regPass2" className="form-label">Confirmar contraseña</label>
                    <input id="regPass2" type="password" name="password_confirm" className="form-control" value={form.password_confirm} onChange={handleChange} required />
                  </div>
                  <div className="col-12">
                    <div className="form-check">
                      <input id="regRec" type="checkbox" name="acepta_recordatorios" className="form-check-input" checked={form.acepta_recordatorios} onChange={handleChange} />
                      <label htmlFor="regRec" className="form-check-label">Acepto recibir recordatorios preventivos</label>
                    </div>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary w-100 mt-4" disabled={submitting}>
                  {submitting ? 'Registrando...' : 'Crear cuenta'}
                </button>
              </form>
              <div className="text-center mt-3 small">
                ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
