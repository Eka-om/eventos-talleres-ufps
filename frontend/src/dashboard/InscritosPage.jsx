import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiGet, apiRequest } from '../api'
import { useAuth } from '../useAuth'
import DashboardLayout from './DashboardLayout'
import Icon from './components/Icon'

async function fetchAllInscriptions(eventId, signal) {
  const rows = []
  let page = 1
  let hasNext = true
  while (hasNext) {
    const params = new URLSearchParams({ evento: String(eventId), page: String(page) })
    const url = `/inscripciones/?${params}`
    const result = await apiGet(url, { signal })
    if (Array.isArray(result)) return result
    if (!Array.isArray(result?.results)) throw new Error('La respuesta de inscripciones no tiene el formato esperado.')
    rows.push(...result.results)
    hasNext = Boolean(result.next)
    page += 1
  }
  return rows
}

export default function InscritosPage() {
  const { id } = useParams()
  const auth = useAuth()
  const [state, setState] = useState({ id: null, status: 'loading', event: null, attendees: [], inscriptions: [], error: '' })
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    Promise.all([
      apiGet(`/eventos/${id}/`, { signal: controller.signal }),
      apiGet(`/eventos/${id}/inscritos/`, { signal: controller.signal }),
      fetchAllInscriptions(id, controller.signal),
    ]).then(([event, attendees, inscriptions]) => {
      if (!active) return
      setState({ id, status: 'success', event, attendees, inscriptions, error: '' })
    }).catch((error) => {
      if (!active || error.name === 'AbortError') return
      setState((current) => ({ ...current, id, status: 'error', error: error.message || 'No se pudo cargar la lista de inscritos.' }))
    })
    return () => { active = false; controller.abort() }
  }, [id, retryKey])

  const retry = useCallback(() => setRetryKey((value) => value + 1), [])

  const markAttendance = async (registration) => {
    setBusyId(registration.id)
    setNotice('')
    try {
      const token = await auth.user.getIdToken()
      await apiRequest(`/inscripciones/${registration.id}/marcar-asistencia/`, { method: 'POST', token })
      setState((current) => ({
        ...current,
        inscriptions: current.inscriptions.map((item) => item.id === registration.id ? { ...item, asistio: true } : item),
      }))
      setNotice('Asistencia marcada correctamente.')
    } catch (error) {
      setNotice(error.status === 401
        ? 'Tu sesión expiró. Vuelve a iniciar sesión para marcar asistencia.'
        : error.status === 403
          ? 'Solo quien creó esta inscripción puede marcar su asistencia.'
          : error.message || 'No se pudo marcar la asistencia.')
    } finally { setBusyId(null) }
  }

  const attendeesById = new Map((state.attendees || []).map((attendee) => [String(attendee.id), attendee]))
  const status = state.id === id ? state.status : 'loading'
  const registrations = state.inscriptions.map((registration) => ({
    ...registration,
    attendee: attendeesById.get(String(registration.asistente)),
    isOwner: auth.profile?.id != null && String(registration.creado_por) === String(auth.profile.id),
  }))

  return (
    <DashboardLayout title="Inscritos">
      <div className="registrations-page">
        <Link className="create-event-back" to={`/eventos/${id}`}>← Volver al evento</Link>
        <header className="events-list-heading registrations-heading">
          <div>
            <p className="dashboard-section-heading__eyebrow">GESTIÓN DE ASISTENCIA</p>
            <h2>{state.event?.nombre || 'Personas inscritas'}</h2>
            <p>Consulta los registros del evento y marca asistencia en las inscripciones que organizas.</p>
          </div>
          {status === 'success' && <span className="registrations-count">{registrations.length} inscritos</span>}
        </header>

        {notice && <div className="events-list-notice" role="status"><span>{notice}</span><button type="button" aria-label="Cerrar mensaje" onClick={() => setNotice('')}><Icon name="close" size={16} /></button></div>}
        {status === 'loading' && <section className="events-list-state" role="status"><h2>Cargando inscritos</h2><p>Estamos consultando las inscripciones del evento.</p></section>}
        {status === 'error' && <section className="events-list-state events-list-state--error" role="alert"><h2>No pudimos cargar los inscritos</h2><p>{state.error}</p><button className="dashboard-button dashboard-button--secondary" type="button" onClick={retry}>Reintentar</button></section>}
        {status === 'success' && registrations.length === 0 && <section className="events-list-state"><h2>Aún no hay inscritos</h2><p>Las inscripciones aparecerán aquí cuando se registren.</p></section>}
        {status === 'success' && registrations.length > 0 && (
          <div className="registrations-list">
            {registrations.map((registration) => {
              const person = registration.attendee
              return (
                <article className="registration-card" key={registration.id}>
                  <span className="registration-card__avatar" aria-hidden="true">{(person?.nombre || '?').charAt(0).toUpperCase()}</span>
                  <div className="registration-card__person">
                    <h3>{person?.nombre || 'Asistente sin datos'}</h3>
                    <p>{person?.correo || 'Correo no disponible'}</p>
                    {person?.programa && <small>{person.programa}</small>}
                  </div>
                  <span className={`registration-card__status${registration.asistio ? ' is-attended' : ''}`}>
                    <Icon name={registration.asistio ? 'check' : 'clock'} size={15} />
                    {registration.asistio ? 'Asistió' : 'Pendiente'}
                  </span>
                  {registration.isOwner && !registration.asistio && (
                    <button className="dashboard-button dashboard-button--primary registration-card__action" type="button" disabled={busyId === registration.id} onClick={() => markAttendance(registration)}>
                      {busyId === registration.id ? 'Guardando…' : 'Marcar asistencia'}
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
