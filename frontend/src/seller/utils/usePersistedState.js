import { useEffect, useState } from 'react'

export default function usePersistedState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const storedValue = window.localStorage.getItem(key)
      return storedValue ? JSON.parse(storedValue) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Keep the page usable when browser storage is disabled or full.
    }
  }, [key, value])

  return [value, setValue]
}
