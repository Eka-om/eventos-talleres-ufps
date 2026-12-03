import { useMemo, useState } from 'react'
import Icon from './Icon'
import { formatMonthTitle, getDateKey, getMonthStart } from '../utils'
import { useCurrentTime } from '../clock'

const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

function calendarDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function labelForDate(key) {
  const date = new Date(`${key}T12:00:00-05:00`)
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)
}

export default function CalendarWidget({ events, selectedDate, onSelectDate }) {
  const now = useCurrentTime()
  const [month, setMonth] = useState(() => getMonthStart(now))
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const todayKey = getDateKey(now)
  const eventDates = useMemo(() => {
    const dates = new Map()
    events.forEach((event) => {
      const key = getDateKey(event.fecha)
      if (key) dates.set(key, (dates.get(key) || 0) + 1)
    })
    return dates
  }, [events])

  const leadingBlanks = (new Date(year, monthIndex, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cells = [
    ...Array.from({ length: leadingBlanks }, (_, index) => ({ key: `blank-${index}`, day: null })),
    ...Array.from({ length: daysInMonth }, (_, index) => ({
      key: calendarDateKey(year, monthIndex, index + 1),
      day: index + 1,
    })),
  ]

  const selectedCount = selectedDate ? eventDates.get(selectedDate) || 0 : 0
  const changeMonth = (amount) => {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1))
  }

  return (
    <section className="dashboard-widget calendar-widget" id="calendar" aria-labelledby="calendar-title">
      <div className="widget-heading">
        <div>
          <p className="widget-eyebrow">ORGANIZA TU TIEMPO</p>
          <h2 id="calendar-title">Mi calendario</h2>
        </div>
        <span className="widget-heading__icon"><Icon name="calendar" size={18} /></span>
      </div>

      <div className="calendar-widget__month-row">
        <h3>{formatMonthTitle(year, monthIndex)}</h3>
        <div className="calendar-widget__controls">
          <button type="button" aria-label="Mes anterior" onClick={() => changeMonth(-1)}><Icon name="left" size={16} /></button>
          <button type="button" aria-label="Mes siguiente" onClick={() => changeMonth(1)}><Icon name="right" size={16} /></button>
        </div>
      </div>

      <div className="calendar-grid" aria-label={`Calendario de ${formatMonthTitle(year, monthIndex)}`}>
        {weekdays.map((day, index) => <span className="calendar-grid__weekday" key={`${day}-${index}`}>{day}</span>)}
        {cells.map(({ key, day }) => {
          if (!day) return <span className="calendar-grid__blank" aria-hidden="true" key={key} />
          const dateKey = key
          const count = eventDates.get(dateKey) || 0
          return (
            <button
              className={`calendar-grid__day ${count ? 'has-events' : ''} ${dateKey === selectedDate ? 'is-selected' : ''} ${dateKey === todayKey ? 'is-today' : ''}`}
              type="button"
              aria-label={`${labelForDate(dateKey)}${count ? `, ${count} ${count === 1 ? 'evento' : 'eventos'}` : ', sin eventos'}`}
              aria-pressed={dateKey === selectedDate}
              aria-current={dateKey === todayKey ? 'date' : undefined}
              onClick={() => onSelectDate(dateKey === selectedDate ? '' : dateKey)}
              key={dateKey}
            >
              <span>{day}</span>
              {count > 0 && <i aria-hidden="true" />}
            </button>
          )
        })}
      </div>

      <div className="calendar-widget__foot">
        {selectedDate
          ? <><span className="calendar-widget__selected-dot" />{selectedCount ? `${selectedCount} ${selectedCount === 1 ? 'evento' : 'eventos'} · ${labelForDate(selectedDate)}` : `Sin eventos · ${labelForDate(selectedDate)}`}</>
          : <><span className="calendar-widget__selected-dot" />Días marcados tienen eventos</>}
      </div>
    </section>
  )
}
