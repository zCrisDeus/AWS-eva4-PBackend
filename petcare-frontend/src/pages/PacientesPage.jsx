import { useEffect, useState } from 'react';
import api, { extractList, formatApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_MASCOTA = {
  tutor: '',
  nombre: '',
  especie: 'PERRO',
  raza: '',
  fecha_nacimiento: '',
  peso_kg: '',
};

const EMPTY_TUTOR = {
  rut: '',
  nombre: '',
  apellidos: '',
  telefono: '',
  email: '',
  direccion: '',
  acepta_recordatorios: true,
};

export default function PacientesPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'administrador';
  const isTeam = ['administrador', 'veterinario', 'recepcion'].includes(user?.rol);

  const [tutores, setTutores] = useState([]);
  const [mascotas, setMascotas] = useState([]);
  const [mascotaForm, setMascotaForm] = useState(EMPTY_MASCOTA);
  const [editingMascotaId, setEditingMascotaId] = useState(null);
  const [tutorForm, setTutorForm] = useState(EMPTY_TUTOR);
  const [editingTutorId, setEditingTutorId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [resTutores, resMascotas] = await Promise.all([
        api.get('/api/pacientes/tutores/'),
        api.get('/api/pacientes/mascotas/'),
      ]);
      setTutores(extractList(resTutores.data));
      setMascotas(extractList(resMascotas.data));
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMascotaSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    const payload = {
      nombre: mascotaForm.nombre,
      especie: mascotaForm.especie,
      raza: mascotaForm.raza || null,
      fecha_nacimiento: mascotaForm.fecha_nacimiento || null,
      peso_kg: mascotaForm.peso_kg === '' ? null : mascotaForm.peso_kg,
    };
    if (isTeam) {
      payload.tutor = Number(mascotaForm.tutor);
    }

    try {
      if (editingMascotaId) {
        await api.patch(`/api/pacientes/mascotas/${editingMascotaId}/`, payload);
        setFeedback({ type: 'success', text: 'Mascota actualizada en PostgreSQL RDS.' });
      } else {
        await api.post('/api/pacientes/mascotas/', payload);
        setFeedback({ type: 'success', text: 'Mascota registrada en PostgreSQL RDS.' });
      }
      setMascotaForm(EMPTY_MASCOTA);
      setEditingMascotaId(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const handleEditMascota = (m) => {
    setEditingMascotaId(m.id);
    setMascotaForm({
      tutor: m.tutor || '',
      nombre: m.nombre || '',
      especie: m.especie || 'PERRO',
      raza: m.raza || '',
      fecha_nacimiento: m.fecha_nacimiento || '',
      peso_kg: m.peso_kg ?? '',
    });
  };

  const handleDeleteMascota = async (id) => {
    if (!window.confirm('¿Eliminar esta mascota?')) return;
    try {
      await api.delete(`/api/pacientes/mascotas/${id}/`);
      setFeedback({ type: 'success', text: 'Mascota eliminada.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const handleTutorSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      if (editingTutorId) {
        await api.patch(`/api/pacientes/tutores/${editingTutorId}/`, tutorForm);
        setFeedback({ type: 'success', text: 'Tutor actualizado correctamente.' });
      } else {
        await api.post('/api/pacientes/tutores/', tutorForm);
        setFeedback({ type: 'success', text: 'Tutor creado en PostgreSQL RDS.' });
      }
      setTutorForm(EMPTY_TUTOR);
      setEditingTutorId(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const handleEditTutor = (t) => {
    setEditingTutorId(t.id);
    setTutorForm({
      rut: t.rut || '',
      nombre: t.nombre || '',
      apellidos: t.apellidos || '',
      telefono: t.telefono || '',
      email: t.email || '',
      direccion: t.direccion || '',
      acepta_recordatorios: Boolean(t.acepta_recordatorios),
    });
  };

  const handleDeleteTutor = async (id) => {
    if (!window.confirm('¿Eliminar este tutor y sus mascotas asociadas?')) return;
    try {
      await api.delete(`/api/pacientes/tutores/${id}/`);
      setFeedback({ type: 'success', text: 'Tutor eliminado.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  if (loading) {
    return <div className="container py-4 text-muted">Cargando pacientes y tutores...</div>;
  }

  return (
    <div className="container pb-5">
      <h3 className="fw-bold text-primary mb-3">Gestión de Pacientes y Tutores</h3>

      {feedback.text && (
        <div className={`alert alert-${feedback.type} py-2 small`}>{feedback.text}</div>
      )}

      {/* SECCIÓN MASCOTAS */}
      <div className="row g-4 mb-5">
        <div className="col-lg-4">
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white fw-bold">
              {editingMascotaId ? 'Editar Mascota' : 'Nueva Mascota'}
            </div>
            <div className="card-body">
              <form onSubmit={handleMascotaSubmit}>
                {isTeam && (
                  <div className="mb-2">
                    <label htmlFor="mTutor" className="form-label small">Tutor</label>
                    <select
                      id="mTutor"
                      className="form-select form-select-sm"
                      value={mascotaForm.tutor}
                      onChange={(e) => setMascotaForm({ ...mascotaForm, tutor: e.target.value })}
                      required
                    >
                      <option value="">Selecciona un tutor...</option>
                      {tutores.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nombre} {t.apellidos} ({t.rut})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="mb-2">
                  <label htmlFor="mNombre" className="form-label small">Nombre</label>
                  <input
                    id="mNombre"
                    className="form-control form-control-sm"
                    value={mascotaForm.nombre}
                    onChange={(e) => setMascotaForm({ ...mascotaForm, nombre: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-2">
                  <label htmlFor="mEspecie" className="form-label small">Especie</label>
                  <select
                    id="mEspecie"
                    className="form-select form-select-sm"
                    value={mascotaForm.especie}
                    onChange={(e) => setMascotaForm({ ...mascotaForm, especie: e.target.value })}
                  >
                    <option value="PERRO">Perro</option>
                    <option value="GATO">Gato</option>
                    <option value="EXOTICO">Exótico</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>
                <div className="mb-2">
                  <label htmlFor="mRaza" className="form-label small">Raza</label>
                  <input
                    id="mRaza"
                    className="form-control form-control-sm"
                    value={mascotaForm.raza}
                    onChange={(e) => setMascotaForm({ ...mascotaForm, raza: e.target.value })}
                  />
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label htmlFor="mNac" className="form-label small">Nacimiento</label>
                    <input
                      id="mNac"
                      type="date"
                      className="form-control form-control-sm"
                      value={mascotaForm.fecha_nacimiento}
                      onChange={(e) =>
                        setMascotaForm({ ...mascotaForm, fecha_nacimiento: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="mPeso" className="form-label small">Peso (kg)</label>
                    <input
                      id="mPeso"
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control form-control-sm"
                      value={mascotaForm.peso_kg}
                      onChange={(e) => setMascotaForm({ ...mascotaForm, peso_kg: e.target.value })}
                    />
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-primary btn-sm w-100">
                    {editingMascotaId ? 'Actualizar' : 'Guardar Mascota'}
                  </button>
                  {editingMascotaId && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setEditingMascotaId(null);
                        setMascotaForm(EMPTY_MASCOTA);
                      }}
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white fw-bold">
              Mascotas Registradas ({mascotas.length})
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light">
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Especie / Raza</th>
                    <th>Tutor</th>
                    <th>Peso</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {mascotas.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-3">
                        No hay mascotas registradas.
                      </td>
                    </tr>
                  ) : (
                    mascotas.map((m) => (
                      <tr key={m.id}>
                        <td>#{m.id}</td>
                        <td className="fw-semibold">{m.nombre}</td>
                        <td>
                          {m.especie} {m.raza ? `· ${m.raza}` : ''}
                        </td>
                        <td>{m.tutor_nombre || `Tutor #${m.tutor}`}</td>
                        <td>{m.peso_kg ? `${m.peso_kg} kg` : '-'}</td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm me-1"
                            onClick={() => handleEditMascota(m)}
                          >
                            Editar
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDeleteMascota(m.id)}
                            >
                              Eliminar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* SECCIÓN TUTORES */}
      <div className="row g-4">
        {(isTeam || editingTutorId) && (
          <div className="col-lg-4">
            <div className="card shadow-sm border-0">
              <div className="card-header bg-white fw-bold">
                {editingTutorId ? 'Editar Tutor' : 'Nuevo Tutor'}
              </div>
              <div className="card-body">
                <form onSubmit={handleTutorSubmit}>
                  <div className="mb-2">
                    <label htmlFor="tRut" className="form-label small">RUT</label>
                    <input
                      id="tRut"
                      className="form-control form-control-sm"
                      placeholder="12345678-9"
                      value={tutorForm.rut}
                      onChange={(e) => setTutorForm({ ...tutorForm, rut: e.target.value })}
                      required
                    />
                  </div>
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label htmlFor="tNombre" className="form-label small">Nombre</label>
                      <input
                        id="tNombre"
                        className="form-control form-control-sm"
                        value={tutorForm.nombre}
                        onChange={(e) => setTutorForm({ ...tutorForm, nombre: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-6">
                      <label htmlFor="tApellidos" className="form-label small">Apellidos</label>
                      <input
                        id="tApellidos"
                        className="form-control form-control-sm"
                        value={tutorForm.apellidos}
                        onChange={(e) => setTutorForm({ ...tutorForm, apellidos: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-2">
                    <label htmlFor="tEmail" className="form-label small">Correo</label>
                    <input
                      id="tEmail"
                      type="email"
                      className="form-control form-control-sm"
                      value={tutorForm.email}
                      onChange={(e) => setTutorForm({ ...tutorForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label htmlFor="tTel" className="form-label small">Teléfono</label>
                    <input
                      id="tTel"
                      className="form-control form-control-sm"
                      value={tutorForm.telefono}
                      onChange={(e) => setTutorForm({ ...tutorForm, telefono: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="tDir" className="form-label small">Dirección</label>
                    <input
                      id="tDir"
                      className="form-control form-control-sm"
                      value={tutorForm.direccion}
                      onChange={(e) => setTutorForm({ ...tutorForm, direccion: e.target.value })}
                    />
                  </div>
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-primary btn-sm w-100">
                      {editingTutorId ? 'Actualizar' : 'Guardar Tutor'}
                    </button>
                    {editingTutorId && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditingTutorId(null);
                          setTutorForm(EMPTY_TUTOR);
                        }}
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        <div className={isTeam || editingTutorId ? 'col-lg-8' : 'col-12'}>
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white fw-bold">
              Tutores Registrados ({tutores.length})
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light">
                  <tr>
                    <th>RUT</th>
                    <th>Nombre</th>
                    <th>Correo</th>
                    <th>Teléfono</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {tutores.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center text-muted py-3">
                        No hay tutores registrados.
                      </td>
                    </tr>
                  ) : (
                    tutores.map((t) => (
                      <tr key={t.id}>
                        <td>{t.rut}</td>
                        <td className="fw-semibold">
                          {t.nombre} {t.apellidos}
                        </td>
                        <td>{t.email}</td>
                        <td>{t.telefono}</td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm me-1"
                            onClick={() => handleEditTutor(t)}
                          >
                            Editar
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDeleteTutor(t.id)}
                            >
                              Eliminar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
