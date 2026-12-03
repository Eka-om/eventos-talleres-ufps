import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiGet, apiRequest } from '../api'
import { useAuth } from '../useAuth'
import DashboardLayout from './DashboardLayout'

function localDateTimeMinimum() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

function errorText(value) {
  return Array.isArray(value) ? value.join(' ') : String(value)
}

function dateTimeInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

export default function EventCreatePage({ edit = false }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const { id: routeId } = useParams()
  const eventId = edit ? routeId : null
  const [minDateTime] = useState(localDateTimeMinimum)
  const [form, setForm] = useState({ nombre: '', descripcion: '', fecha: '', lugar: '', cupo: '20' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [editData, setEditData] = useState(() => ({ id: null, status: edit ? 'loading' : 'ready', error: '' }))
  const editStatus = editData.id === eventId ? editData.status : edit ? 'loading' : 'ready'

  useEffect(() => {
    if (!edit || !eventId) return undefined
    const controller = new AbortController()
    let active = true

    apiGet(`/eventos/${eventId}/`, { signal: controller.signal })
      .then((event) => {
        if (!active) return
        if (!auth.profile?.id || String(event.creado_por) !== String(auth.profile.id)) {
          setEditData({ id: eventId, status: 'forbidden', error: 'Solo quien creó este evento puede editarlo.' })
          return
        }
        setForm({
          nombre: event.nombre || '',
          descripcion: event.descripcion || '',
          fecha: dateTimeInput(event.fecha),
          lugar: event.lugar || '',
          cupo: String(event.cupo ?? ''),
        })
        setEditData({ id: eventId, status: 'ready', error: '' })
      })
      .catch((error) => {
        if (!active || error.name === 'AbortError') return
        setEditData({ id: eventId, status: 'error', error: error.message || 'No se pudo cargar el evento para editarlo.' })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [edit, eventId, auth.profile?.id])

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: '' }))
    setFormError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setFieldErrors({})
    setFormError('')

    try {
      const token = await auth.user.getIdToken()
      const saved = await apiRequest(edit ? `/eventos/${eventId}/` : '/eventos/', {
        method: edit ? 'PATCH' : 'POST',
        token,
        body: {
          nombre: form.nombre.trim(),
          descripcion: form.descripcion.trim(),
          fecha: new Date(form.fecha).toISOString(),
          lugar: form.lugar.trim(),
          cupo: Number(form.cupo),
        },
      })
      navigate(`/eventos/${edit ? eventId : saved.id}`, { replace: true })
    } catch (error) {
      if (error.data && typeof error.data === 'object') {
        const errors = Object.fromEntries(Object.entries(error.data).map(([field, value]) => [field, errorText(value)]))
        setFieldErrors(errors)
      }
      setFormError(error.status === 401
        ? 'Tu sesión expiró. Vuelve a iniciar sesión e inténtalo de nuevo.'
        : error.status === 403
          ? edit ? 'No tienes permiso para editar este evento.' : 'No tienes permiso para crear este evento.'
          : error.message || 'No se pudo guardar el evento.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout title={edit ? 'Editar evento' : 'Crear evento'}>
      <div className="create-event-page">
        <Link className="create-event-back" to="/">← Volver al panel</Link>
        <div className="create-event-heading">
          <p className="dashboard-section-heading__eyebrow">{edit ? 'ACTUALIZAR ACTIVIDAD' : 'NUEVA ACTIVIDAD'}</p>
          <h2>{edit ? 'Editar evento' : 'Crear evento'}</h2>
          <p>{edit ? 'Actualiza la información del evento que organizas.' : 'Comparte los datos principales para agregarlo a la agenda universitaria.'}</p>
        </div>

        {editStatus === 'loading' && <section className="events-list-state" role="status"><h2>Cargando evento</h2><p>Estamos consultando la información para editarla.</p></section>}
        {(editStatus === 'error' || editStatus === 'forbidden') && <section className="events-list-state events-list-state--error" role="alert"><h2>{editStatus === 'forbidden' ? 'Sin permiso para editar' : 'No pudimos abrir el formulario'}</h2><p>{editData.error}</p><Link className="dashboard-button dashboard-button--secondary" to="/eventos">Volver a eventos</Link></section>}
        {editStatus === 'ready' && (
          <form className="create-event-form" onSubmit={submit}>
            {formError && <div className="create-event-form__error" role="alert">{formError}</div>}
            <label className="create-event-field create-event-field--wide">
              <span>Nombre del evento <b>*</b></span>
              <input name="nombre" value={form.nombre} onChange={updateField} maxLength={200} required aria-invalid={Boolean(fieldErrors.nombre)} />
              {fieldErrors.nombre && <small>{fieldErrors.nombre}</small>}
            </label>
            <label className="create-event-field create-event-field--wide">
              <span>Descripción</span>
              <textarea name="descripcion" value={form.descripcion} onChange={updateField} rows={4} placeholder="¿Qué podrán aprender o vivir los asistentes?" />
              {fieldErrors.descripcion && <small>{fieldErrors.descripcion}</small>}
            </label>
            <label className="create-event-field">
              <span>Fecha y hora <b>*</b></span>
              <input type="datetime-local" name="fecha" value={form.fecha} min={edit ? undefined : minDateTime} onChange={updateField} required aria-invalid={Boolean(fieldErrors.fecha)} />
              {fieldErrors.fecha && <small>{fieldErrors.fecha}</small>}
            </label>
            <label className="create-event-field">
              <span>Lugar <b>*</b></span>
              <input name="lugar" value={form.lugar} onChange={updateField} maxLength={200} required aria-invalid={Boolean(fieldErrors.lugar)} placeholder="Auditorio, aula…" />
              {fieldErrors.lugar && <small>{fieldErrors.lugar}</small>}
            </label>
            <label className="create-event-field">
              <span>Cupo <b>*</b></span>
              <input type="number" name="cupo" value={form.cupo} onChange={updateField} min="1" step="1" required aria-invalid={Boolean(fieldErrors.cupo)} />
              {fieldErrors.cupo && <small>{fieldErrors.cupo}</small>}
            </label>
            <div className="create-event-form__actions create-event-field--wide">
              <button className="dashboard-button dashboard-button--primary" type="submit" disabled={saving || auth.loading}>
                {saving ? 'Guardando…' : edit ? 'Guardar cambios' : 'Publicar evento'}
              </button>
              <Link className="dashboard-button dashboard-button--secondary" to="/">Cancelar</Link>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  )
}
