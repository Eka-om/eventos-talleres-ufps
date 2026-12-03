import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { apiGet, apiRequest } from '../api'
import { useAuth } from '../useAuth'
import DashboardLayout from './DashboardLayout'
import EventCard from './components/EventCard'
import Icon from './components/Icon'

function makeListParams(page, search, place) {
  const params = new URLSearchParams()
  if (page > 1) params.set('page', String(page))
  if (search) params.set('search', search)
  if (place) params.set('lugar', place)
  return params
}

function EventsState({ title, message, error = false, onRetry, onClear }) {
  return (
    <section className={`events-list-state${error ? ' events-list-state--error' : ''}`} role={error ? 'alert' : 'status'}>
      <span className="events-list-state__icon" aria-hidden="true"><Icon name={error ? 'warning' : 'calendar'} size={20} /></span>
      <h2>{title}</h2>
      <p>{message}</p>
      {onRetry && <button className="dashboard-button dashboard-button--secondary" type="button" onClick={onRetry}>Reintentar</button>}
      {onClear && <button className="dashboard-button dashboard-button--secondary" type="button" onClick={onClear}>Limpiar filtros</button>}
    </section>
  )
}

function EventListLoading() {
  return (
    <div className="dashboard-event-grid" role="status" aria-label="Cargando eventos">
      {[0, 1, 2].map((item) => <div className="dashboard-event-skeleton" key={item}><span /><div><i /><i /><i /></div></div>)}
    </div>
  )
}

export default function EventListPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [data, setData] = useState({ count: 0, results: [], next: null, previous: null })
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [retryKey, setRetryKey] = useState(0)

  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const search = searchParams.get('search')?.trim() || ''
  const place = searchParams.get('lugar')?.trim() || ''

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const params = makeListParams(page, search, place)
    const query = params.toString()

    apiGet(`/eventos/${query ? `?${query}` : ''}`, { signal: controller.signal })
      .then((response) => {
        if (!active) return
        const results = Array.isArray(response) ? response : response.results
        if (!Array.isArray(results)) throw new Error('La respuesta de eventos no tiene el formato esperado.')
        setData({
          count: response.count ?? results.length,
          results,
          next: response.next ?? null,
          previous: response.previous ?? null,
        })
        setError('')
        setStatus('success')
      })
      .catch((requestError) => {
        if (!active || requestError.name === 'AbortError') return
        setError(requestError.message || 'Ocurrió un error inesperado.')
        setStatus('error')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [page, search, place, retryKey])

  const updateQuery = (nextPage, nextSearch = search, nextPlace = place) => {
    setStatus('loading')
    setActionError('')
    setActionMessage('')
    setSearchParams(makeListParams(nextPage, nextSearch, nextPlace))
  }

  const applyFilters = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    updateQuery(1, String(form.get('search') || '').trim(), String(form.get('lugar') || '').trim())
  }

  const clearFilters = () => updateQuery(1, '', '')

  const deleteEvent = async (event) => {
    if (!auth.user || !window.confirm(`¿Quieres eliminar «${event.nombre}»?`)) return
    setDeletingId(event.id)
    setActionError('')
    setActionMessage('')

    try {
      const token = await auth.user.getIdToken()
      await apiRequest(`/eventos/${event.id}/`, { method: 'DELETE', token })
      setActionMessage('El evento se eliminó correctamente.')
      if (data.results.length === 1 && page > 1) updateQuery(page - 1)
      else {
        setStatus('loading')
        setRetryKey((current) => current + 1)
      }
    } catch (requestError) {
      setActionError(requestError.status === 401
        ? 'Tu sesión expiró. Vuelve a iniciar sesión para eliminar este evento.'
        : requestError.status === 403
          ? 'No tienes permiso para eliminar este evento.'
          : requestError.message || 'No se pudo eliminar el evento.')
    } finally {
      setDeletingId(null)
    }
  }

  const retry = () => {
    setStatus('loading')
    setRetryKey((current) => current + 1)
  }

  const clearNotice = () => {
    setActionError('')
    setActionMessage('')
  }

  return (
    <DashboardLayout title="Eventos y talleres">
      <div className="events-list-page">
        <header className="events-list-heading">
          <div>
            <p className="dashboard-section-heading__eyebrow">AGENDA UNIVERSITARIA</p>
            <h2>Explora los eventos</h2>
            <p>Busca por nombre o descripción y filtra por lugar.</p>
          </div>
          <Link className="dashboard-button dashboard-button--primary" to="/eventos/nuevo">
            <Icon name="plus" size={16} /> Crear evento
          </Link>
        </header>

        <form className="events-list-filters" onSubmit={applyFilters} key={`${search}|${place}`}>
          <label className="events-list-filter">
            <span>Buscar eventos</span>
            <input name="search" type="search" defaultValue={search} placeholder="Nombre o descripción" />
          </label>
          <label className="events-list-filter">
            <span>Lugar exacto</span>
            <input name="lugar" defaultValue={place} placeholder="Ej. Aula SA-401" />
          </label>
          <div className="events-list-filter__actions">
            <button className="dashboard-button dashboard-button--primary" type="submit"><Icon name="search" size={15} /> Buscar</button>
            {(search || place) && <button className="dashboard-button dashboard-button--secondary" type="button" onClick={clearFilters}>Limpiar</button>}
          </div>
        </form>

        {(actionError || actionMessage) && (
          <div className={`events-list-notice${actionError ? ' events-list-notice--error' : ''}`} role={actionError ? 'alert' : 'status'}>
            <span>{actionError || actionMessage}</span>
            <button type="button" aria-label="Cerrar mensaje" onClick={clearNotice}><Icon name="close" size={16} /></button>
          </div>
        )}

        <div className="events-list-results-heading">
          <h2>Resultados</h2>
          {status === 'success' && <span>{data.count} {data.count === 1 ? 'evento' : 'eventos'}</span>}
        </div>

        {status === 'loading' && <EventListLoading />}
        {status === 'error' && <EventsState title="No pudimos cargar los eventos" message={error} error onRetry={retry} />}
        {status === 'success' && data.results.length === 0 && (
          <EventsState
            title="No encontramos eventos"
            message={search || place ? 'Prueba con otra búsqueda o limpia los filtros.' : 'Todavía no hay eventos publicados.'}
            onClear={search || place ? clearFilters : undefined}
          />
        )}
        {status === 'success' && data.results.length > 0 && (
          <>
            <div className="dashboard-event-grid events-list-grid">
              {data.results.map((event, index) => (
                <EventCard
                  event={event}
                  index={index}
                  key={event.id}
                  onOpen={(id) => navigate(`/eventos/${id}`)}
                  currentUserId={auth.profile?.id}
                  onDelete={deleteEvent}
                  deleteBusy={deletingId === event.id}
                />
              ))}
            </div>
            {(data.previous || data.next) && (
              <nav className="events-list-pagination" aria-label="Paginación de eventos">
                <button className="dashboard-button dashboard-button--secondary" type="button" disabled={!data.previous || status === 'loading'} onClick={() => updateQuery(page - 1)}>
                  <Icon name="left" size={15} /> Anterior
                </button>
                <span>Página {page} de {Math.max(1, Math.ceil(data.count / 10))}</span>
                <button className="dashboard-button dashboard-button--secondary" type="button" disabled={!data.next || status === 'loading'} onClick={() => updateQuery(page + 1)}>
                  Siguiente <Icon name="right" size={15} />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
