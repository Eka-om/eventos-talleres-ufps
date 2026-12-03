import { useSyncExternalStore } from 'react'

let currentTime = Date.now()
let clockInterval = null
const subscribers = new Set()

function getSnapshot() {
  return currentTime
}

function notifySubscribers() {
  const nextTime = Date.now()
  if (nextTime === currentTime) return
  currentTime = nextTime
  subscribers.forEach((notify) => notify())
}

function subscribe(notify) {
  subscribers.add(notify)
  if (clockInterval === null) clockInterval = setInterval(notifySubscribers, 30_000)

  return () => {
    subscribers.delete(notify)
    if (subscribers.size === 0 && clockInterval !== null) {
      clearInterval(clockInterval)
      clockInterval = null
    }
  }
}

export function useCurrentTime() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
