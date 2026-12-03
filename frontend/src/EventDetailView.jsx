import { Link } from 'react-router-dom'
import DashboardLayout from './dashboard/DashboardLayout'

function parseFecha(value) {
  if (!value) return null
  const text = String(value).trim()
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(text)
  if (Number.isNaN(date.getTime())) return null
  return { date, hasTime: !dateOnly && /\d{2}:\d{2}/.test(text) }
}

function formatFecha(value) {
  const parsed = parseFecha(value)
  if (!parsed) return value || 'Por confirmar'
  const date = parsed.date.toLocaleDateString('es-CO', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
  const time = parsed.hasTime
    ? parsed.date.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })
    : null
  return { date: date.charAt(0).toUpperCase() + date.slice(1), time }
}

function getCapacity(totalValue, availableValue) {
  const total = Number(totalValue)
  const available = Number(availableValue)
  if (!Number.isFinite(available)) return null
  const safeAvailable = Math.max(0, available)
  const hasTotal = Number.isFinite(total) && total > 0
  const percent = hasTotal ? Math.round((safeAvailable / total) * 100) : 0
  return {
    available: safeAvailable,
    total: hasTotal ? total : null,
    percent,
    isFull: safeAvailable === 0,
    isLow: safeAvailable > 0 && hasTotal && percent <= 20,
  }
}

function DetailState({ title, message, error = false }) {
  return (
    <section className={`event-detail-state${error ? ' event-detail-state--error' : ''}`} role={error ? 'alert' : 'status'}>
      <span className="event-detail-state__mark" aria-hidden="true">{error ? '!' : 'E'}</span>
      <h2>{title}</h2>
      {message && <p>{message}</p>}
    </section>
  )
}

export function EventDetailView({ event = null, status = 'loading', error = null, onBack }) {
  const parsedDate = event ? formatFecha(event.fecha) : null
  const dateInfo = typeof parsedDate === 'object' ? parsedDate : { date: parsedDate, time: null }
  const capacity = event ? getCapacity(event.cupo, event.cupos_disponibles) : null
  const errorMessage = typeof error === 'string' ? error : error?.message

  return (
    <DashboardLayout title="Detalle del evento">
      <div className="event-detail-page" aria-busy={status === 'loading'}>
        <button className="event-detail-back" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> Volver al panel
        </button>

        {status === 'loading' && (
          <DetailState title="Cargando evento" message="Estamos consultando la información de la actividad." />
        )}
        {status === 'error' && (
          <DetailState title="No pudimos cargar este evento" message={errorMessage || 'Intenta de nuevo en unos segundos.'} error />
        )}
        {(status === 'empty' || (status === 'success' && !event)) && (
          <DetailState title="No encontramos este evento" message="Puede que ya no esté disponible o que el enlace no sea correcto." />
        )}

        {status === 'success' && event && (
          <>
            <header className="event-detail-heading">
              <span className="event-detail-heading__eyebrow">EVENTO · AGENDA UNIVERSITARIA</span>
              <h2>{event.nombre}</h2>
              <p>{event.descripcion || 'Este evento no tiene descripción.'}</p>
              <Link className="dashboard-button dashboard-button--secondary event-detail-attendees-link" to={`/eventos/${event.id}/inscritos`}>
                Ver inscritos y asistencia
              </Link>
            </header>

            <div className="event-detail-grid">
              <section className="event-detail-card" aria-labelledby="event-detail-about">
                <div className="event-detail-card__heading">
                  <span className="event-detail-card__icon" aria-hidden="true">E</span>
                  <div>
                    <p>INFORMACIÓN</p>
                    <h3 id="event-detail-about">Sobre el evento</h3>
                  </div>
                </div>
                <p className="event-detail-description">{event.descripcion || 'No se agregó una descripción para esta actividad.'}</p>
              </section>

              <aside className="event-detail-card event-detail-card--facts" aria-label="Datos del evento">
                <h3>Detalles</h3>
                <dl className="event-detail-facts">
                  <div>
                    <dt>Fecha y hora</dt>
                    <dd>{dateInfo.date}{dateInfo.time && <small>{dateInfo.time}</small>}</dd>
                  </div>
                  <div><dt>Lugar</dt><dd>{event.lugar || 'Por confirmar'}</dd></div>
                  <div><dt>Organiza</dt><dd>{event.creado_por_nombre || 'Sin indicar'}</dd></div>
                  <div>
                    <dt>Cupos disponibles</dt>
                    <dd>
                      {capacity ? (
                        <div className={`event-detail-capacity${capacity.isFull ? ' is-full' : ''}${capacity.isLow ? ' is-low' : ''}`}>
                          <strong>{capacity.isFull ? 'Cupos agotados' : `${capacity.available} ${capacity.available === 1 ? 'cupo disponible' : 'cupos disponibles'}`}</strong>
                          <div className="event-detail-capacity__track" aria-label={`${capacity.percent}% de cupos disponibles`}>
                            <span style={{ width: `${capacity.percent}%` }} />
                          </div>
                          {capacity.total !== null && <small>Capacidad total: {capacity.total}</small>}
                        </div>
                      ) : 'Sin información'}
                    </dd>
                  </div>
                </dl>
              </aside>
            </div>
          </>
        )}

        <Link className="event-detail-home-link" to="/">Ir al panel principal</Link>
      </div>
    </DashboardLayout>
  )
}

export default EventDetailView
