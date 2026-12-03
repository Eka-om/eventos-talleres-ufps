import { Link } from 'react-router-dom'
import Icon from './Icon'
import { formatEventDate, getDateKey, isUpcoming } from '../utils'
import { useCurrentTime } from '../clock'

function dateCover(event) {
  const dateKey = getDateKey(event.fecha)
  if (!dateKey) return { day: '—', month: 'POR CONFIRMAR' }
  const date = new Date(`${dateKey}T12:00:00-05:00`)
  return {
    day: date.toLocaleDateString('es-CO', { day: '2-digit', timeZone: 'America/Bogota' }),
    month: date.toLocaleDateString('es-CO', { month: 'short', timeZone: 'America/Bogota' }).replace('.', '').toUpperCase(),
  }
}

export default function EventCard({ event, index = 0, onOpen, currentUserId, onDelete, deleteBusy = false }) {
  const now = useCurrentTime()
  const isOwner = currentUserId !== undefined
    && currentUserId !== null
    && String(event.creado_por) === String(currentUserId)
  const date = dateCover(event)
  const capacity = Math.max(0, Number(event.cupo) || 0)
  const available = Math.max(0, Number(event.cupos_disponibles) || 0)
  const availability = capacity ? Math.min(100, Math.round((available / capacity) * 100)) : 0
  const isFull = capacity > 0 && available === 0
  const today = getDateKey(event.fecha) === getDateKey(now)
  const state = isUpcoming(event, now) ? (today ? 'Hoy' : 'Próximo') : 'Finalizado'

  return (
    <article className={`event-card event-card--tone-${index % 4}`}>
      <div className="event-card__cover" aria-hidden="true">
        <span className="event-card__cover-brand">EVENTIA <i /> AGENDA</span>
        <span className="event-card__cover-date"><strong>{date.day}</strong><small>{date.month}</small></span>
        <span className="event-card__cover-shape" />
        <span className="event-card__cover-type">EVENTO</span>
      </div>
      <div className="event-card__body">
        <div className="event-card__eyebrow-row">
          <span className="event-card__type">{state}</span>
          <span className={`event-card__capacity-label ${isFull ? 'is-full' : ''}`}>
            {isFull ? 'Cupos agotados' : `${available} cupos disponibles`}
          </span>
        </div>
        <h3 className="event-card__title">{event.nombre}</h3>
        <div className="event-card__meta">
          <span><Icon name="calendar" size={15} />{formatEventDate(event.fecha)}</span>
          <span><Icon name="pin" size={15} />{event.lugar || 'Lugar por confirmar'}</span>
        </div>
        {capacity > 0 && (
          <div className="event-card__capacity" aria-label={`${available} de ${capacity} cupos disponibles`}>
            <span className="event-card__capacity-track"><i style={{ width: `${availability}%` }} /></span>
            <span>{available}/{capacity}</span>
          </div>
        )}
        <div className="event-card__actions">
          <button className="event-card__details" type="button" onClick={() => onOpen(event.id)}>
            Ver detalles <Icon name="arrow" size={16} />
          </button>
          {isOwner && (
            <>
              <Link className="event-card__owner-action" to={`/eventos/${event.id}/editar`}><Icon name="edit" size={14} />Editar</Link>
              <button className="event-card__owner-action event-card__owner-action--delete" type="button" onClick={() => onDelete?.(event)} disabled={deleteBusy}>
                <Icon name="trash" size={14} />{deleteBusy ? 'Eliminando…' : 'Eliminar'}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}
