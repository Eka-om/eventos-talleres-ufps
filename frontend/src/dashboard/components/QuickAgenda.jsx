import Icon from './Icon'
import { formatEventTime, getDateKey, getTodayKey, addDaysToKey } from '../utils'
import { useCurrentTime } from '../clock'

function AgendaGroup({ title, events, tone }) {
  return (
    <div className={`quick-agenda__group quick-agenda__group--${tone}`}>
      <h3>{title}</h3>
      {events.length ? (
        <ul>
          {events.map((event) => (
            <li key={event.id} className="quick-agenda__item">
              <time>{formatEventTime(event.fecha)}</time>
              <span className="quick-agenda__line" />
              <span className="quick-agenda__event-title">{event.nombre}</span>
              <small>{event.lugar || 'Lugar por confirmar'}</small>
            </li>
          ))}
        </ul>
      ) : <p className="quick-agenda__empty">Sin actividades programadas.</p>}
    </div>
  )
}

export default function QuickAgenda({ events }) {
  const now = useCurrentTime()
  const today = getTodayKey(now)
  const tomorrow = addDaysToKey(today, 1)
  const todayEvents = events
    .filter((event) => getDateKey(event.fecha) === today && new Date(event.fecha).getTime() >= now)
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
  const tomorrowEvents = events
    .filter((event) => getDateKey(event.fecha) === tomorrow)
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))

  return (
    <section className="dashboard-widget quick-agenda" aria-labelledby="quick-agenda-title">
      <div className="widget-heading">
        <div>
          <p className="widget-eyebrow">LO QUE SIGUE</p>
          <h2 id="quick-agenda-title">Hoy y mañana</h2>
        </div>
        <span className="widget-heading__icon widget-heading__icon--teal"><Icon name="clock" size={18} /></span>
      </div>
      <AgendaGroup title="HOY" events={todayEvents} tone="indigo" />
      <AgendaGroup title="MAÑANA" events={tomorrowEvents} tone="teal" />
    </section>
  )
}
