import Icon from './Icon'

export default function StatCard({ label, value, helper, badge, icon, accent = 'indigo', loading = false }) {
  return (
    <article className={`stat-card stat-card--${accent}`}>
      <div className="stat-card__top">
        <span className={`stat-card__icon stat-card__icon--${accent}`}><Icon name={icon} size={19} /></span>
        <span className="stat-card__badge">{badge}</span>
      </div>
      <p className="stat-card__label">{label}</p>
      {loading
        ? <span className="stat-card__skeleton" aria-label="Cargando métrica" />
        : <strong className="stat-card__value">{value ?? '—'}</strong>}
      <p className="stat-card__helper">{helper}</p>
    </article>
  )
}
