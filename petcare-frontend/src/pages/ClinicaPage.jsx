import { useEffect, useState } from 'react';
import api, { extractList, formatApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_FICHA = {
  mascota: '',
  profesional: '',
  diagnostico: '',
  tratamiento: '',
  receta_medica: '',
  examenes: '',
};

const EMPTY_REC = {
  mascota: '',
  tipo: 'VACUNA',
  fecha_programada: '',
  mensaje: '',
  estado: 'PENDIENTE',
};

export default function ClinicaPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'administrador';
  const canWrite = ['administrador', 'veterinario'].includes(user?.rol);

  const [fichas, setFichas] = useState([]);
  const [recordatorios, setRecordatorios] = useState([]);
  const [mascotas, setMascotas] = useState([]);
  const [profesionales, setProfesionales] = useState([]);

  const [fichaForm, setFichaForm] = useState(EMPTY_FICHA);
  const [archivo, setArchivo] = useState(null);
  const [editingFichaId, setEditingFichaId] = useState(null);

  const [recForm, setRecForm] = useState(EMPTY_REC);
  const [editingRecId, setEditingRecId] = useState(null);

  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [resFichas, resRecs, resMascotas, resProfs] = await Promise.all([
        api.get('/api/clinica/fichas/'),
        api.get('/api/clinica/recordatorios/'),
        api.get('/api/pacientes/mascotas/'),
        api.get('/api/agendamiento/profesionales/'),
      ]);
      setFichas(extractList(resFichas.data));
      setRecordatorios(extractList(resRecs.data));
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

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setArchivo(null);
      return;
    }
    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setFeedback({ type: 'danger', text: 'El archivo supera el máximo permitido de 5 MB.' });
      e.target.value = '';
      return;
    }
    setArchivo(file);
  };

  const handleFichaSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    const formData = new FormData();
    formData.append('mascota', fichaForm.mascota);
    if (fichaForm.profesional) {
      formData.append('profesional', fichaForm.profesional);
    }
    formData.append('diagnostico', fichaForm.diagnostico);
    formData.append('tratamiento', fichaForm.tratamiento);
    formData.append('receta_medica', fichaForm.receta_medica);
    formData.append('examenes', fichaForm.examenes);
    if (archivo) {
      formData.append('archivo_adjunto', archivo);
    }

    try {
      if (editingFichaId) {
        await api.patch(`/api/clinica/fichas/${editingFichaId}/`, formData);
        setFeedback({ type: 'success', text: 'Ficha clínica actualizada.' });
      } else {
        await api.post('/api/clinica/fichas/', formData);
        setFeedback({
          type: 'success',
          text: archivo
            ? 'Ficha creada en RDS y archivo subido al bucket S3.'
            : 'Ficha clínica guardada en RDS.',
        });
      }
      setFichaForm(EMPTY_FICHA);
      setArchivo(null);
      setEditingFichaId(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const handleEditFicha = (f) => {
    setEditingFichaId(f.id);
    setArchivo(null);
    setFichaForm({
      mascota: f.mascota || '',
      profesional: f.profesional || '',
      diagnostico: f.diagnostico || '',
      tratamiento: f.tratamiento || '',
      receta_medica: f.receta_medica || '',
      examenes: f.examenes || '',
    });
  };

  const handleDeleteFicha = async (id) => {
    if (!window.confirm('¿Eliminar esta ficha clínica?')) return;
    try {
      await api.delete(`/api/clinica/fichas/${id}/`);
      setFeedback({ type: 'success', text: 'Ficha clínica eliminada.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const handleRecSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    const payload = {
      mascota: Number(recForm.mascota),
      tipo: recForm.tipo,
      fecha_programada: recForm.fecha_programada,
      mensaje: recForm.mensaje,
      estado: recForm.estado,
    };
    try {
      if (editingRecId) {
        await api.patch(`/api/clinica/recordatorios/${editingRecId}/`, payload);
        setFeedback({ type: 'success', text: 'Recordatorio actualizado.' });
      } else {
        await api.post('/api/clinica/recordatorios/', payload);
        setFeedback({ type: 'success', text: 'Recordatorio programado en RDS.' });
      }
      setRecForm(EMPTY_REC);
      setEditingRecId(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const handleEditRec = (r) => {
    setEditingRecId(r.id);
    setRecForm({
      mascota: r.mascota,
      tipo: r.tipo,
      fecha_programada: r.fecha_programada,
      mensaje: r.mensaje,
      estado: r.estado,
    });
  };

  const handleDeleteRec = async (id) => {
    if (!window.confirm('¿Eliminar este recordatorio?')) return;
    try {
      await api.delete(`/api/clinica/recordatorios/${id}/`);
      setFeedback({ type: 'success', text: 'Recordatorio eliminado.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'danger', text: formatApiError(err) });
    }
  };

  const resolveFileUrl = (url) => {
    if (!url) return '#';
    return url.startsWith('http') ? url : `${import.meta.env.VITE_API_URL}${url}`;
  };

  if (loading) {
    return <div className="container py-4 text-muted">Cargando historial clínico...</div>;
  }

  return (
    <div className="container pb-5">
      <h3 className="fw-bold text-primary mb-3">Fichas Clínicas, Adjuntos S3 y Recordatorios</h3>

      {feedback.text && (
        <div className={`alert alert-${feedback.type} py-2 small`}>{feedback.text}</div>
      )}

      {/* SECCIÓN FICHAS CLÍNICAS + S3 */}
      <div className="row g-4 mb-5">
        {canWrite && (
          <div className="col-lg-4">
            <div className="card shadow-sm border-0">
              <div className="card-header bg-white fw-bold">
                {editingFichaId ? 'Editar Ficha Clínica' : 'Nueva Ficha Clínica'}
              </div>
              <div className="card-body">
                <form onSubmit={handleFichaSubmit}>
                  <div className="mb-2">
                    <label htmlFor="fMascota" className="form-label small">Mascota</label>
                    <select
                      id="fMascota"
                      className="form-select form-select-sm"
                      value={fichaForm.mascota}
                      onChange={(e) => setFichaForm({ ...fichaForm, mascota: e.target.value })}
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
                    <label htmlFor="fProf" className="form-label small">Profesional tratante</label>
                    <select
                      id="fProf"
                      className="form-select form-select-sm"
                      value={fichaForm.profesional}
                      onChange={(e) => setFichaForm({ ...fichaForm, profesional: e.target.value })}
                    >
                      <option value="">Opcional...</option>
                      {profesionales.map((p) => (
                        <option key={p.id} value={p.id}>
                          Dr/a. {p.nombre} {p.apellidos}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-2">
                    <label htmlFor="fDiag" className="form-label small">Diagnóstico</label>
                    <textarea
                      id="fDiag"
                      rows="2"
                      className="form-control form-control-sm"
                      value={fichaForm.diagnostico}
                      onChange={(e) => setFichaForm({ ...fichaForm, diagnostico: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label htmlFor="fTrat" className="form-label small">Tratamiento</label>
                    <textarea
                      id="fTrat"
                      rows="2"
                      className="form-control form-control-sm"
                      value={fichaForm.tratamiento}
                      onChange={(e) => setFichaForm({ ...fichaForm, tratamiento: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label htmlFor="fReceta" className="form-label small">Receta médica</label>
                    <input
                      id="fReceta"
                      className="form-control form-control-sm"
                      value={fichaForm.receta_medica}
                      onChange={(e) =>
                        setFichaForm({ ...fichaForm, receta_medica: e.target.value })
                      }
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="fFile" className="form-label small">
                      Adjunto S3 (PDF, JPG, PNG · máx 5 MB)
                    </label>
                    <input
                      id="fFile"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="form-control form-control-sm"
                      onChange={handleFileChange}
                    />
                  </div>
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-primary btn-sm w-100">
                      {editingFichaId ? 'Actualizar Ficha' : 'Guardar Ficha'}
                    </button>
                    {editingFichaId && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditingFichaId(null);
                          setFichaForm(EMPTY_FICHA);
                          setArchivo(null);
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

        <div className={canWrite ? 'col-lg-8' : 'col-12'}>
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white fw-bold">
              Fichas Clínicas ({fichas.length})
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light">
                  <tr>
                    <th>Mascota</th>
                    <th>Diagnóstico / Tratamiento</th>
                    <th>Archivo S3</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {fichas.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center text-muted py-3">
                        No hay fichas clínicas registradas.
                      </td>
                    </tr>
                  ) : (
                    fichas.map((f) => (
                      <tr key={f.id}>
                        <td>
                          <div className="fw-semibold">{f.mascota_nombre || `#${f.mascota}`}</div>
                          <div className="text-muted">{f.profesional_nombre || 'Sin asignar'}</div>
                        </td>
                        <td>
                          <div>
                            <strong>Dx:</strong> {f.diagnostico}
                          </div>
                          <div className="text-muted">
                            <strong>Tx:</strong> {f.tratamiento}
                          </div>
                        </td>
                        <td>
                          {f.archivo_adjunto ? (
                            <a
                              href={resolveFileUrl(f.archivo_adjunto)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-outline-success btn-sm"
                            >
                              <i className="bi bi-cloud-arrow-down me-1"></i>Ver S3
                            </a>
                          ) : (
                            <span className="text-muted">Sin archivo</span>
                          )}
                        </td>
                        <td className="text-end">
                          {canWrite && (
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm me-1"
                              onClick={() => handleEditFicha(f)}
                            >
                              Editar
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDeleteFicha(f.id)}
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

      {/* SECCIÓN RECORDATORIOS */}
      <div className="row g-4">
        {canWrite && (
          <div className="col-lg-4">
            <div className="card shadow-sm border-0">
              <div className="card-header bg-white fw-bold">
                {editingRecId ? 'Editar Recordatorio' : 'Nuevo Recordatorio'}
              </div>
              <div className="card-body">
                <form onSubmit={handleRecSubmit}>
                  <div className="mb-2">
                    <label htmlFor="rMascota" className="form-label small">Mascota</label>
                    <select
                      id="rMascota"
                      className="form-select form-select-sm"
                      value={recForm.mascota}
                      onChange={(e) => setRecForm({ ...recForm, mascota: e.target.value })}
                      required
                    >
                      <option value="">Selecciona mascota...</option>
                      {mascotas.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label htmlFor="rTipo" className="form-label small">Tipo</label>
                      <select
                        id="rTipo"
                        className="form-select form-select-sm"
                        value={recForm.tipo}
                        onChange={(e) => setRecForm({ ...recForm, tipo: e.target.value })}
                      >
                        <option value="VACUNA">Vacunación</option>
                        <option value="CONTROL">Control Periódico</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label htmlFor="rFecha" className="form-label small">Fecha</label>
                      <input
                        id="rFecha"
                        type="date"
                        className="form-control form-control-sm"
                        value={recForm.fecha_programada}
                        onChange={(e) =>
                          setRecForm({ ...recForm, fecha_programada: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-2">
                    <label htmlFor="rEstado" className="form-label small">Estado</label>
                    <select
                      id="rEstado"
                      className="form-select form-select-sm"
                      value={recForm.estado}
                      onChange={(e) => setRecForm({ ...recForm, estado: e.target.value })}
                    >
                      <option value="PENDIENTE">Pendiente</option>
                      <option value="ENVIADO">Enviado</option>
                      <option value="COMPLETADO">Completado</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label htmlFor="rMsg" className="form-label small">Mensaje</label>
                    <textarea
                      id="rMsg"
                      rows="2"
                      className="form-control form-control-sm"
                      value={recForm.mensaje}
                      onChange={(e) => setRecForm({ ...recForm, mensaje: e.target.value })}
                      required
                    />
                  </div>
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-primary btn-sm w-100">
                      {editingRecId ? 'Actualizar' : 'Guardar Recordatorio'}
                    </button>
                    {editingRecId && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditingRecId(null);
                          setRecForm(EMPTY_REC);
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

        <div className={canWrite ? 'col-lg-8' : 'col-12'}>
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white fw-bold">
              Recordatorios Preventivos ({recordatorios.length})
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light">
                  <tr>
                    <th>Mascota</th>
                    <th>Tipo</th>
                    <th>Fecha</th>
                    <th>Mensaje</th>
                    <th>Estado</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {recordatorios.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-3">
                        No hay recordatorios registrados.
                      </td>
                    </tr>
                  ) : (
                    recordatorios.map((r) => (
                      <tr key={r.id}>
                        <td className="fw-semibold">{r.mascota_nombre || `#${r.mascota}`}</td>
                        <td>{r.tipo}</td>
                        <td>{r.fecha_programada}</td>
                        <td>{r.mensaje}</td>
                        <td>
                          <span className="badge bg-warning text-dark">{r.estado}</span>
                        </td>
                        <td className="text-end">
                          {canWrite && (
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm me-1"
                              onClick={() => handleEditRec(r)}
                            >
                              Editar
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDeleteRec(r.id)}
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
