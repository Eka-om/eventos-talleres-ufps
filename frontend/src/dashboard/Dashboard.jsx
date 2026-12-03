import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiGet } from '../api'
import CalendarWidget from './components/CalendarWidget'
import EventCard from './components/EventCard'
import Icon from './components/Icon'
import QuickAgenda from './components/QuickAgenda'
import StatCard from './components/StatCard'
import DashboardLayout from './DashboardLayout'
import { addDaysToKey, formatDashboardDate, formatMonthDay, getDateKey, getTodayKey, isUpcoming } from './utils'
import { useCurrentTime } from './clock'

const periods = [
  { id: 'all', label: 'Todos' },
  { id: 'week', label: 'Próximos 7 días' },
  { id: 'month', label: 'Este mes' },
]

async function fetchAllEvents(signal) {
  const events = []
  let page = 1
  let total = 0
  let hasNext = true

  while (hasNext) {
    const query = new URLSearchParams({ page: String(page), ordering: 'fecha' })
    const response = await apiGet(`/eventos/?${query.toString()}`, { signal })
    const pageEvents = Array.isArray(response) ? response : response.results
    if (!Array.isArray(pageEvents)) throw new Error('La respuesta de eventos no tiene el formato esperado.')
    events.push(...pageEvents)
    total = response.count ?? events.length
    hasNext = Boolean(response.next)
    page += 1
  }

  return { events, count: total }
}

function DashboardError({ message, onRetry }) {
  return (
    <div className="dashboard-error" role="alert">
      <span className="dashboard-error__icon"><Icon name="calendar" size={18} /></span>
      <div><strong>No pudimos cargar los eventos</strong><p>{message}</p></div>
      <button type="button" onClick={onRetry}>Reintentar</button>
    </div>
  )
}

function LoadingCards() {
  return (
    <div className="dashboard-event-grid" aria-label="Cargando eventos">
      {[0, 1, 2].map((item) => <div className="dashboard-event-skeleton" key={item}><span /><div><i /><i /><i /></div></div>)}
    </div>
  )
}

function EmptyEvents({ onClear }) {
  return (
    <div className="dashboard-empty">
      <span className="dashboard-empty__mark"><Icon name="calendar" size={22} /></span>
      <strong>No hay eventos para estos filtros</strong>
      <p>Prueba otro período o limpia la búsqueda para consultar la agenda completa.</p>
      <button type="button" onClick={onClear}>Ver todos los próximos eventos</button>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [events, setEvents] = useState([])
  const [eventTotal, setEventTotal] = useState(0)
  const [assistantCount, setAssistantCount] = useState(null)
  const [status, setStatus] = useState('loading')
  const [assistantError, setAssistantError] = useState('')
  const [eventError, setEventError] = useState('')
  const [retryKey, setRetryKey] = useState(0)
  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState('all')
  const [selectedDate, setSelectedDate] = useState('')
  const [showAll, setShowAll] = useState(false)
  const now = useCurrentTime()

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    Promise.allSettled([
      fetchAllEvents(controller.signal),
      apiGet('/asistentes/', { signal: controller.signal }),
    ]).then(([eventsResult, assistantsResult]) => {
      if (!active) return

      if (eventsResult.status === 'fulfilled') {
        setEvents(eventsResult.value.events)
        setEventTotal(eventsResult.value.count)
        setStatus('success')
      } else if (eventsResult.reason?.name !== 'AbortError') {
        setEventError(eventsResult.reason?.message || 'Ocurrió un error inesperado.')
        setStatus('error')
      }

      if (assistantsResult.status === 'fulfilled') {
        const response = assistantsResult.value
        setAssistantCount(response.count ?? response.results?.length ?? response.length ?? 0)
      } else if (assistantsResult.reason?.name !== 'AbortError') {
        setAssistantError(assistantsResult.reason?.message || 'No se pudo consultar el total de asistentes.')
      }
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [retryKey])

  const upcomingEvents = useMemo(() => events.filter((event) => isUpcoming(event, now)), [events, now])
  const activeEventCount = upcomingEvents.length
  const today = getTodayKey(now)
  const lastDayOfWeek = addDaysToKey(today, 7)
  const currentMonth = today.slice(0, 7)

  const filteredEvents = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-CO')
    return upcomingEvents
      .filter((event) => {
        const dateKey = getDateKey(event.fecha)
        const matchesSearch = !normalizedSearch || [event.nombre, event.descripcion, event.lugar]
          .filter(Boolean)
          .some((value) => String(value).toLocaleLowerCase('es-CO').includes(normalizedSearch))
        const matchesDate = selectedDate ? dateKey === selectedDate : true
        const matchesPeriod = period === 'week'
          ? dateKey >= today && dateKey <= lastDayOfWeek
          : period === 'month'
            ? dateKey.startsWith(currentMonth)
            : true
        return matchesSearch && matchesDate && matchesPeriod
      })
      .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
  }, [upcomingEvents, search, selectedDate, period, today, lastDayOfWeek, currentMonth])

  const visibleEvents = showAll ? filteredEvents : filteredEvents.slice(0, 6)
  const greetingDate = formatDashboardDate(now)

  const retryEvents = () => {
    setStatus('loading')
    setEventError('')
    setAssistantError('')
    setRetryKey((value) => value + 1)
  }

  const selectCalendarDate = (dateKey) => {
    setSelectedDate(dateKey)
    setPeriod('all')
    setShowAll(false)
    if (dateKey) document.getElementById('upcoming')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const clearFilters = () => {
    setSearch('')
    setPeriod('all')
    setSelectedDate('')
    setShowAll(false)
  }

  return (
    <DashboardLayout title="Panel" search={search} onSearchChange={(value) => { setSearch(value); setSelectedDate(''); setShowAll(false) }}>
      <div className="dashboard-welcome" id="dashboard">
        <div>
          <p className="dashboard-welcome__date">{greetingDate}</p>
          <h2>Tu agenda, en un solo lugar.</h2>
          <p className="dashboard-welcome__subtitle">Consulta los próximos eventos y organiza lo que viene.</p>
        </div>
        <Link className="dashboard-welcome__action" to="/eventos/nuevo">
          <Icon name="plus" size={18} />
          <span>Crear evento</span>
        </Link>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-grid__primary">
          <section className="dashboard-stats" aria-label="Resumen de la agenda">
            <StatCard
              label="Eventos activos"
              value={status === 'success' ? activeEventCount.toLocaleString('es-CO') : undefined}
              helper="Eventos con fecha futura"
              badge="Próximos"
              icon="calendar"
              accent="indigo"
              loading={status === 'loading'}
            />
            <StatCard
              label="Asistentes registrados"
              value={assistantCount?.toLocaleString('es-CO')}
              helper={assistantError ? 'No se pudo actualizar el total' : 'Personas registradas en el sistema'}
              badge="Total"
              icon="users"
              accent="teal"
              loading={assistantCount === null && !assistantError}
            />
          </section>

          <section className="dashboard-upcoming" id="upcoming" aria-labelledby="upcoming-title">
            <div className="dashboard-section-heading">
              <div>
                <p className="dashboard-section-heading__eyebrow">AGENDA ABIERTA</p>
                <h2 id="upcoming-title">Próximos eventos y talleres</h2>
                <p>{eventTotal ? `${eventTotal} eventos publicados · ordenados por fecha` : 'Encuentra tu próximo espacio para aprender y compartir.'}</p>
                <Link className="dashboard-section-heading__link" to="/eventos">Ver agenda completa <Icon name="right" size={15} /></Link>
              </div>
              <div className="dashboard-section-heading__decor"><Icon name="calendar" size={19} /></div>
            </div>

            <div className="dashboard-filter-row">
              <div className="dashboard-filter-chips" role="group" aria-label="Filtrar eventos por fecha">
                {periods.map((item) => (
                  <button
                    className={period === item.id && !selectedDate ? 'is-active' : ''}
                    type="button"
                    key={item.id}
                    aria-pressed={period === item.id && !selectedDate}
                    onClick={() => { setPeriod(item.id); setSelectedDate(''); setShowAll(false) }}
                  >{item.label}</button>
                ))}
              </div>
              {selectedDate && (
                <button className="dashboard-selected-date" type="button" onClick={() => setSelectedDate('')}>
                  {formatMonthDay(selectedDate, { year: 'numeric' })}<Icon name="close" size={14} />
                </button>
              )}
            </div>

            {status === 'loading' && <LoadingCards />}
            {status === 'error' && <DashboardError message={eventError} onRetry={retryEvents} />}
            {status === 'success' && filteredEvents.length === 0 && <EmptyEvents onClear={clearFilters} />}
            {status === 'success' && filteredEvents.length > 0 && (
              <>
                <div className="dashboard-event-grid">
                  {visibleEvents.map((event, index) => (
                    <EventCard event={event} index={index} key={event.id} onOpen={(id) => navigate(`/eventos/${id}`)} />
                  ))}
                </div>
                {filteredEvents.length > 6 && (
                  <button className="dashboard-show-all" type="button" onClick={() => setShowAll((value) => !value)}>
                    {showAll ? 'Mostrar menos' : `Ver todos los ${filteredEvents.length} eventos`}<Icon name="right" size={16} />
                  </button>
                )}
              </>
            )}
          </section>
        </div>

        <aside className="dashboard-grid__aside" aria-label="Agenda personal">
          <CalendarWidget events={upcomingEvents} selectedDate={selectedDate} onSelectDate={selectCalendarDate} />
          <QuickAgenda events={upcomingEvents} />
        </aside>
      </div>
    </DashboardLayout>
  )
}
