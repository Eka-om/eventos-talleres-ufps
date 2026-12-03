import React from 'react';
import SessionControl from './SessionControl';
import './EventViews.css';

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/* Convierte `fecha` en Date local. Las fechas sin hora (AAAA-MM-DD) se
   construyen en zona local para evitar el desfase de un día por UTC. */
function parseFecha(value) {
  if (!value) return null;
  const str = String(value).trim();
  const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (soloFecha) {
    const date = new Date(Number(soloFecha[1]), Number(soloFecha[2]) - 1, Number(soloFecha[3]));
    return Number.isNaN(date.getTime()) ? null : { date, hasTime: false };
  }
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return null;
  return { date, hasTime: /\d{2}:\d{2}/.test(str) };
}

function formatHora(date) {
  return date.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
}

function getErrorMessage(error) {
  if (!error) return 'Ocurrió un problema al consultar los eventos. Intenta de nuevo en unos segundos.';
  if (typeof error === 'string') return error;
  return error.message || 'Ocurrió un problema al consultar los eventos. Intenta de nuevo en unos segundos.';
}

function getCupos(cupo, disponibles) {
  const total = Number(cupo);
  const libres = Number(disponibles);
  if (!Number.isFinite(libres)) return null;
  const available = Math.max(0, libres);
  const ratio = Number.isFinite(total) && total > 0 ? Math.min(1, available / total) : 0;
  let state = 'ok';
  if (available === 0) state = 'agotado';
  else if (ratio <= 0.2) state = 'bajo';

  let label;
  if (state === 'agotado') {
    label = 'Cupos agotados';
  } else {
    label = `${available} ${available === 1 ? 'cupo disponible' : 'cupos disponibles'}`;
    if (Number.isFinite(total) && total > 0) label += ` de ${total}`;
  }
  return { state, label, percent: Math.round(ratio * 100) };
}

function EventCard({ event, onOpenEvent }) {
  const fecha = parseFecha(event.fecha);
  const cupos = getCupos(event.cupo, event.cupos_disponibles);
  const titleId = `ev-card-title-${event.id}`;

  return (
    <article className="ev-card" aria-labelledby={titleId} data-capacity={cupos ? cupos.state : undefined}>
      <time className="ev-card__date" dateTime={event.fecha}>
        {fecha ? (
          <>
            <span className="ev-card__day">{fecha.date.getDate()}</span>
            <span className="ev-card__month">{MESES_CORTOS[fecha.date.getMonth()]}</span>
            <span className="ev-card__year">{fecha.date.getFullYear()}</span>
            {fecha.hasTime && <span className="ev-card__time">{formatHora(fecha.date)}</span>}
          </>
        ) : (
          <span className="ev-card__raw">{event.fecha || 'Sin fecha'}</span>
        )}
      </time>

      <div className="ev-card__body">
        <h3 className="ev-card__title" id={titleId}>
          <button type="button" className="ev-card__open" onClick={() => onOpenEvent && onOpenEvent(event.id)}>
            {event.nombre}
          </button>
        </h3>

        {event.descripcion && <p className="ev-card__description">{event.descripcion}</p>}

        <dl className="ev-card__meta">
          <div>
            <dt>Lugar</dt>
            <dd>{event.lugar || 'Por confirmar'}</dd>
          </div>
          <div>
            <dt>Organiza</dt>
            <dd>{event.creado_por_nombre || 'Sin indicar'}</dd>
          </div>
        </dl>

        {cupos && (
          <div className="ev-capacity" data-state={cupos.state}>
            <div className="ev-capacity__bar" aria-hidden="true">
              <span style={{ width: `${cupos.percent}%` }} />
            </div>
            <p className="ev-capacity__label">{cupos.label}</p>
          </div>
        )}

        <span className="ev-card__cta" aria-hidden="true">Ver detalle</span>
      </div>
    </article>
  );
}

function LoadingState() {
  return (
    <div className="ev-loading" role="status">
      <span className="ev-sr-only">Cargando eventos…</span>
      <ul className="ev-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <li key={i}>
            <div className="ev-card ev-card--skeleton">
              <div className="ev-skeleton ev-skeleton--date" />
              <div className="ev-card__body">
                <div className="ev-skeleton ev-skeleton--title" />
                <div className="ev-skeleton ev-skeleton--line" />
                <div className="ev-skeleton ev-skeleton--line ev-skeleton--short" />
                <div className="ev-skeleton ev-skeleton--meta" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ErrorState({ error, onRetry }) {
  return (
    <div className="ev-state ev-state--error" role="alert">
      <h2 className="ev-state__title">No pudimos cargar los eventos</h2>
      <p className="ev-state__text">{getErrorMessage(error)}</p>
      <button type="button" className="ev-btn ev-btn--primary" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  );
}

function EmptyState({ hasFilters, onClearFilters }) {
  return (
    <div className="ev-state" role="status">
      <h2 className="ev-state__title">
        {hasFilters ? 'Ningún evento coincide con tu búsqueda' : 'Aún no hay eventos publicados'}
      </h2>
      <p className="ev-state__text">
        {hasFilters
          ? 'Revisa la ortografía, prueba con menos palabras o quita el filtro de lugar.'
          : 'Cuando la facultad publique nuevas actividades, aparecerán aquí.'}
      </p>
      {hasFilters && (
        <button type="button" className="ev-btn ev-btn--ghost" onClick={onClearFilters}>
          Limpiar filtros
        </button>
      )}
    </div>
  );
}

export function EventListView({
  events = [],
  status = 'loading',
  error = null,
  search = '',
  place = '',
  count,
  page = 1,
  hasPrevious = false,
  hasNext = false,
  onSearchChange,
  onPlaceChange,
  onApplyFilters,
  onClearFilters,
  onRetry,
  onPrevious,
  onNext,
  onOpenEvent,
  user = null,
  profile = null,
  authLoading = false,
  authConfigured = false,
  authError = '',
  onSignIn,
  onSignOut,
}) {
  const hasFilters = Boolean((search || '').trim() || (place || '').trim());
  const isEmpty = status === 'empty' || (status === 'success' && events.length === 0);
  const showList = status === 'success' && events.length > 0;
  const total = typeof count === 'number' ? count : events.length;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onApplyFilters) onApplyFilters();
  };

  let summary = '';
  if (status === 'loading') summary = 'Buscando eventos…';
  else if (showList) summary = `${total} ${total === 1 ? 'evento encontrado' : 'eventos encontrados'}`;

  return (
    <div className="ev-view" id="top">
      <header className="ev-site-header">
        <a className="ev-brand" href="/" aria-label="Eventos y Talleres UFPS, inicio">
          <span className="ev-brand__mark" aria-hidden="true">UFPS</span>
          <span className="ev-brand__text"><strong>Eventos y Talleres</strong><small>AGENDA UNIVERSITARIA</small></span>
        </a>
        <a className="ev-header-link" href="#ev-results">Explorar la agenda <span aria-hidden="true">↘</span></a>
        <SessionControl user={user} profile={profile} loading={authLoading} authConfigured={authConfigured} authError={authError} onSignIn={onSignIn} onSignOut={onSignOut} />
      </header>

      <section className="ev-hero" aria-labelledby="ev-hero-title">
        <div className="ev-hero__inner">
          <div className="ev-hero__copy">
            <p className="ev-kicker"><span /> VIDA UNIVERSITARIA · CÚCUTA</p>
            <h1 id="ev-hero-title">La universidad<br /><em>también se vive.</em></h1>
            <p className="ev-hero__lead">Ideas que se comparten, talentos que se descubren y experiencias que nos conectan. Encuentra tu próximo espacio.</p>
            <a className="ev-hero__cta" href="#ev-results">Explorar eventos <span aria-hidden="true">↓</span></a>
          </div>
          <div className="ev-hero__art" aria-hidden="true">
            <div className="ev-art__orbit ev-art__orbit--one" />
            <div className="ev-art__orbit ev-art__orbit--two" />
            <div className="ev-art__poster">
              <span className="ev-art__poster-label">AGENDA ABIERTA</span>
              <span className="ev-art__poster-number">01</span>
              <span className="ev-art__poster-rule" />
              <span className="ev-art__poster-caption">APRENDER<br />COMPARTIR<br />CREAR</span>
            </div>
            <span className="ev-art__spark ev-art__spark--one">✳</span>
            <span className="ev-art__spark ev-art__spark--two">✦</span>
            <span className="ev-art__note">UN PUNTO DE<br />ENCUENTRO <span>↗</span></span>
          </div>
          <div className="ev-hero__index"><span>01</span><i /><span>AGENDA ABIERTA</span></div>
        </div>
      </section>

      <div className="ev-shell">
        <header className="ev-masthead">
          <div>
            <p className="ev-kicker ev-kicker--light"><span /> DESCUBRE ALGO NUEVO</p>
            <h2 className="ev-masthead__title">La agenda <em>de todos.</em></h2>
          </div>
          <p className="ev-masthead__lead">Encuentros, talleres y momentos para vivir la universidad desde otra perspectiva.</p>
        </header>

        <form className="ev-filters" role="search" aria-label="Buscar eventos" onSubmit={handleSubmit}>
          <div className="ev-field ev-field--grow">
            <label htmlFor="ev-search">Buscar</label>
            <input
              id="ev-search"
              type="search"
              value={search}
              placeholder="Nombre o descripción del evento"
              autoComplete="off"
              onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            />
          </div>
          <div className="ev-field">
            <label htmlFor="ev-place">Lugar</label>
            <input
              id="ev-place"
              type="text"
              value={place}
              placeholder="Auditorio, aula, sala…"
              autoComplete="off"
              onChange={(e) => onPlaceChange && onPlaceChange(e.target.value)}
            />
          </div>
          <div className="ev-filters__actions">
            <button type="submit" className="ev-btn ev-btn--primary">
              Aplicar filtros
            </button>
            <button type="button" className="ev-btn ev-btn--ghost" onClick={onClearFilters} disabled={!hasFilters}>
              Limpiar filtros
            </button>
          </div>
        </form>

        <section id="ev-results" className="ev-results" aria-labelledby="ev-results-title" aria-busy={status === 'loading'}>
          <div className="ev-results__head">
            <h2 id="ev-results-title" className="ev-results__title">Eventos</h2>
            <p className="ev-results__count" aria-live="polite">{summary}</p>
          </div>

          {status === 'loading' && <LoadingState />}
          {status === 'error' && <ErrorState error={error} onRetry={onRetry} />}
          {isEmpty && status !== 'loading' && status !== 'error' && (
            <EmptyState hasFilters={hasFilters} onClearFilters={onClearFilters} />
          )}

          {showList && (
            <>
              <ul className="ev-grid">
                {events.map((event) => (
                  <li key={event.id}>
                    <EventCard event={event} onOpenEvent={onOpenEvent} />
                  </li>
                ))}
              </ul>

              <nav className="ev-pagination" aria-label="Paginación de eventos">
                <button type="button" className="ev-btn ev-btn--ghost" onClick={onPrevious} disabled={!hasPrevious}>
                  Anterior
                </button>
                <p className="ev-pagination__page" aria-current="page">Página {page}</p>
                <button type="button" className="ev-btn ev-btn--ghost" onClick={onNext} disabled={!hasNext}>
                  Siguiente
                </button>
              </nav>
            </>
          )}
        </section>
      </div>

      <section className="ev-community" aria-label="Comunidad universitaria">
        <span className="ev-community__symbol" aria-hidden="true">✳</span>
        <p>La universidad no solo se estudia.<br /><em>También se vive.</em></p>
        <span className="ev-community__credit">UFPS · CÚCUTA, COLOMBIA</span>
      </section>
      <footer className="ev-footer">
        <a className="ev-brand ev-brand--footer" href="/" aria-label="Eventos y Talleres UFPS, inicio">
          <span className="ev-brand__mark" aria-hidden="true">UFPS</span>
          <span className="ev-brand__text"><strong>Eventos y Talleres</strong><small>AGENDA UNIVERSITARIA</small></span>
        </a>
        <span>Espacios para aprender, compartir y crear.</span>
        <a className="ev-footer__top" href="#top">Volver arriba ↑</a>
      </footer>
    </div>
  );
}

export default EventListView;
