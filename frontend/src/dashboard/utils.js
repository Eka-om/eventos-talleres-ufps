export const EVENT_TIME_ZONE = 'America/Bogota'

export function getDateKey(value) {
  if (!value) return ''
  const raw = String(value)
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  if (dateOnly) return raw

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: EVENT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]))
  return `${values.year}-${values.month}-${values.day}`
}

export function getTodayKey(now = Date.now()) {
  return getDateKey(now)
}

export function getMonthStart(timestamp) {
  const date = new Date(timestamp)
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function formatDashboardDate(timestamp) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: EVENT_TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(timestamp))
}

export function addDaysToKey(key, amount) {
  if (!key) return ''
  const date = new Date(`${key}T12:00:00-05:00`)
  date.setDate(date.getDate() + amount)
  return getDateKey(date)
}

export function formatEventDate(value, options = {}) {
  if (!value) return 'Fecha por confirmar'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha por confirmar'
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: EVENT_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    ...options,
  }).format(date)
}

export function formatEventTime(value) {
  if (!value) return 'Hora por confirmar'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Hora por confirmar'
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: EVENT_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function formatMonthDay(key, options = {}) {
  const date = new Date(`${key}T12:00:00-05:00`)
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: EVENT_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    ...options,
  }).format(date)
}

export function formatMonthTitle(year, month) {
  const date = new Date(Date.UTC(year, month, 15, 17))
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: EVENT_TIME_ZONE,
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function isUpcoming(event, now = Date.now()) {
  const time = new Date(event.fecha).getTime()
  return Number.isFinite(time) && time >= now
}
