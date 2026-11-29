import { useEffect, useState } from 'react';
import api, { extractList, formatApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const EMPTY_CITA = {
  mascota: '',
  profesional: '',
  fecha: '',
  hora: '10:00',
  duracion_minutos: 30,
  motivo: '',
  estado: 'PROGRAMADA',
};

export default function AgendamientoPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'administrador';
  const isTutor = user?.rol === 'tutor';

  const [citas, setCitas] = useState([]);
  const [mascotas, setMascotas] = useState([]);
  const [profesionales, setProfesionales] = useState([]);
  const [citaForm, setCitaForm] = useState(EMPTY_CITA);
  const [editingCitaId, setEditingCitaId] = useState(null);

  const [profForm, setProfForm] = useState({ nombre: '', apellidos: '', especialidad: '', activo: true });
  const [horarioForm, setHorarioForm] = useState({
    profesional: '',
    dia_semana: 0,
    inicio: '09:00',
    fin: '18:00',
  });

  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [resCitas, resMascotas, resProfs] = await Promise.all([
        api.get('/api/agendamiento/citas/'),
        api.get('/api/pacientes/mascotas/'),
        api.get('/api/agendamiento/profesionales/'),
      ]);
      setCitas(extractList(resCitas.data));
      setMascotas(extractList(resMascotas.data));
      setProfesionales(extractList(resProfs.data));
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCitaSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    const payload = {
      mascota: Number(citaForm.mascota),
      profesional: Number(citaForm.profesional),
      fecha: citaForm.fecha,
      hora: citaForm.hora,
      duracion_minutos: Number(citaForm.duracion_minutos),
      motivo: citaForm.motivo,
      estado: citaForm.estado,
    };
    try {
      if (editingCitaId) {
        await api.patch(`/api/agendamiento/citas/${editingCitaId}/`, payload);
        setFeedback({ type: 'success', text: 'Cita médica actualizada.' });
      } else {
        await api.post('/api/agendamiento/citas/', payload);
        setFeedback({ type: 'success', text: 'Cita médica agendada correctamente.' });
      }
      setCitaForm(EMPTY_CITA);
      setEditingCitaId(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const handleEditCita = (c) => {
    setEditingCitaId(c.id);
    setCitaForm({
      mascota: c.mascota,
      profesional: c.profesional,
      fecha: c.fecha,
      hora: c.hora?.slice(0, 5) || '10:00',
      duracion_minutos: c.duracion_minutos,
      motivo: c.motivo,
      estado: c.estado,
    });
  };

  const handleDeleteCita = async (id) => {
    if (!window.confirm('¿Eliminar esta cita médica?')) return;
    try {
      await api.delete(`/api/agendamiento/citas/${id}/`);
      setFeedback({ type: 'success', text: 'Cita eliminada.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const handleCreateProfesional = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/agendamiento/profesionales/', profForm);
      setProfForm({ nombre: '', apellidos: '', especialidad: '', activo: true });
      setFeedback({ type: 'success', text: 'Profesional registrado.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const handleCreateHorario = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/agendamiento/horarios/', {
        profesional: Number(horarioForm.profesional),
        dia_semana: Number(horarioForm.dia_semana),
        inicio: horarioForm.inicio,
        fin: horarioForm.fin,
      });
      setFeedback({ type: 'success', text: 'Bloque horario asignado al profesional.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  if (loading) {
    return <div className="container py-4 text-muted">Cargando agenda médica...</div>;
  }

  return (
    <div className="container pb-5">
      <h3 className="fw-bold text-primary mb-3">Agendamiento de Citas Médicas</h3>

      {feedback.text && (
        <div className={`alert alert-${feedback.type} py-2 small`}>{feedback.text}</div>
      )}

      <div className="row g-4 mb-5">
        <div className="col-lg-4">
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white fw-bold">
              {editingCitaId ? 'Modificar Cita' : 'Reservar Nueva Cita'}
            </div>
            <div className="card-body">
              <form onSubmit={handleCitaSubmit}>
                <div className="mb-2">
                  <label htmlFor="cMascota" className="form-label small">Mascota</label>
                  <select
                    id="cMascota"
                    className="form-select form-select-sm"
                    value={citaForm.mascota}
                    onChange={(e) => setCitaForm({ ...citaForm, mascota: e.target.value })}
                    required
                  >
                    <option value="">Selecciona mascota...</option>
                    {mascotas.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nombre} ({m.especie})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mb-2">
                  <label htmlFor="cProf" className="form-label small">Profesional</label>
                  <select
                    id="cProf"
                    className="form-select form-select-sm"
                    value={citaForm.profesional}
                    onChange={(e) => setCitaForm({ ...citaForm, profesional: e.target.value })}
                    required
                  >
                    <option value="">Selecciona veterinario...</option>
                    {profesionales.map((p) => (
                      <option key={p.id} value={p.id}>
                        Dr/a. {p.nombre} {p.apellidos} - {p.especialidad}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="row g-2 mb-2">
                  <div className="col-6">
                    <label htmlFor="cFecha" className="form-label small">Fecha</label>
                    <input
                      id="cFecha"
                      type="date"
                      className="form-control form-control-sm"
                      value={citaForm.fecha}
                      onChange={(e) => setCitaForm({ ...citaForm, fecha: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="cHora" className="form-label small">Hora</label>
                    <input
                      id="cHora"
                      type="time"
                      className="form-control form-control-sm"
                      value={citaForm.hora}
                      onChange={(e) => setCitaForm({ ...citaForm, hora: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="row g-2 mb-2">
                  <div className="col-6">
                    <label htmlFor="cDur" className="form-label small">Duración (min)</label>
                    <input
                      id="cDur"
                      type="number"
                      min="15"
                      max="240"
                      step="15"
                      className="form-control form-control-sm"
                      value={citaForm.duracion_minutos}
                      onChange={(e) =>
                        setCitaForm({ ...citaForm, duracion_minutos: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="cEstado" className="form-label small">Estado</label>
                    <select
                      id="cEstado"
                      className="form-select form-select-sm"
                      value={citaForm.estado}
                      onChange={(e) => setCitaForm({ ...citaForm, estado: e.target.value })}
                      disabled={!editingCitaId && isTutor}
                    >
                      <option value="PROGRAMADA">Programada</option>
                      {!isTutor && <option value="COMPLETADA">Completada</option>}
                      <option value="CANCELADA">Cancelada</option>
                    </select>
                  </div>
                </div>
                <div className="mb-3">
                  <label htmlFor="cMotivo" className="form-label small">Motivo de consulta</label>
                  <textarea
                    id="cMotivo"
                    rows="2"
                    className="form-control form-control-sm"
                    value={citaForm.motivo}
                    onChange={(e) => setCitaForm({ ...citaForm, motivo: e.target.value })}
                    required
                  />
                </div>
                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-primary btn-sm w-100">
                    {editingCitaId ? 'Actualizar Cita' : 'Agendar Cita'}
                  </button>
                  {editingCitaId && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setEditingCitaId(null);
                        setCitaForm(EMPTY_CITA);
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
          <div className="card shadow-sm border-0 mb-4">
            <div className="card-header bg-white fw-bold">Citas Programadas ({citas.length})</div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light">
                  <tr>
                    <th>Fecha / Hora</th>
                    <th>Mascota</th>
                    <th>Profesional</th>
                    <th>Motivo</th>
                    <th>Estado</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {citas.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-3">
                        No hay citas registradas.
                      </td>
                    </tr>
                  ) : (
                    citas.map((c) => (
                      <tr key={c.id}>
                        <td>
                          {c.fecha} <span className="text-muted">{c.hora?.slice(0, 5)}</span>
                        </td>
                        <td className="fw-semibold">{c.mascota_nombre || `#${c.mascota}`}</td>
                        <td>{c.profesional_nombre || `#${c.profesional}`}</td>
                        <td>{c.motivo}</td>
                        <td>
                          <span
                            className={`badge ${
                              c.estado === 'COMPLETADA'
                                ? 'bg-success'
                                : c.estado === 'CANCELADA'
                                ? 'bg-secondary'
                                : 'bg-info text-dark'
                            }`}
                          >
                            {c.estado}
                          </span>
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm me-1"
                            onClick={() => handleEditCita(c)}
                          >
                            Editar
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDeleteCita(c.id)}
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

          <div className="card shadow-sm border-0">
            <div className="card-header bg-white fw-bold">
              Disponibilidad de Profesionales ({profesionales.length})
            </div>
            <div className="card-body small">
              {profesionales.length === 0 ? (
                <p className="text-muted mb-0">
                  Aún no hay profesionales activos. Crea uno debajo para habilitar reservas.
                </p>
              ) : (
                <ul className="list-group list-group-flush">
                  {profesionales.map((p) => (
                    <li key={p.id} className="list-group-item px-0">
                      <strong>
                        Dr/a. {p.nombre} {p.apellidos}
                      </strong>{' '}
                      ({p.especialidad}) —{' '}
                      {p.horarios?.length > 0
                        ? p.horarios
                            .map(
                              (h) =>
                                `${DIAS_SEMANA[h.dia_semana]} ${h.inicio.slice(0, 5)}-${h.fin.slice(
                                  0,
                                  5
                                )}`
                            )
                            .join(' | ')
                        : 'Sin bloques horarios asignados'}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* GESTIÓN DE PROFESIONALES Y HORARIOS SOLO PARA ADMIN */}
      {isAdmin && (
        <div className="row g-4">
          <div className="col-md-6">
            <div className="card shadow-sm border-0">
              <div className="card-header bg-white fw-bold">Registrar Profesional (Admin)</div>
              <div className="card-body">
                <form onSubmit={handleCreateProfesional} className="row g-2">
                  <div className="col-6">
                    <input
                      className="form-control form-control-sm"
                      placeholder="Nombre"
                      value={profForm.nombre}
                      onChange={(e) => setProfForm({ ...profForm, nombre: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <input
                      className="form-control form-control-sm"
                      placeholder="Apellidos"
                      value={profForm.apellidos}
                      onChange={(e) => setProfForm({ ...profForm, apellidos: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-8">
                    <input
                      className="form-control form-control-sm"
                      placeholder="Especialidad (ej. Medicina General)"
                      value={profForm.especialidad}
                      onChange={(e) => setProfForm({ ...profForm, especialidad: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <button type="submit" className="btn btn-dark btn-sm w-100">
                      Crear
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="card shadow-sm border-0">
              <div className="card-header bg-white fw-bold">Asignar Bloque Horario (Admin)</div>
              <div className="card-body">
                <form onSubmit={handleCreateHorario} className="row g-2">
                  <div className="col-6">
                    <select
                      className="form-select form-select-sm"
                      value={horarioForm.profesional}
                      onChange={(e) =>
                        setHorarioForm({ ...horarioForm, profesional: e.target.value })
                      }
                      required
                    >
                      <option value="">Profesional...</option>
                      {profesionales.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre} {p.apellidos}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <select
                      className="form-select form-select-sm"
                      value={horarioForm.dia_semana}
                      onChange={(e) =>
                        setHorarioForm({ ...horarioForm, dia_semana: e.target.value })
                      }
                    >
                      {DIAS_SEMANA.map((dia, idx) => (
                        <option key={dia} value={idx}>
                          {dia}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-4">
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={horarioForm.inicio}
                      onChange={(e) => setHorarioForm({ ...horarioForm, inicio: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={horarioForm.fin}
                      onChange={(e) => setHorarioForm({ ...horarioForm, fin: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <button type="submit" className="btn btn-dark btn-sm w-100">
                      Agregar
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
