import { useEffect, useRef, useState } from 'react'
import { withDefaults } from './lib/defaults.js'

const SAVE_DELAY_MS = 400

/**
 * Loads Vizier's data from the local server (data/vizier.json) and saves it
 * back, debounced, whenever it changes.
 *
 * status: 'loading' | 'saved' | 'saving' | 'error'
 */
export function useSavedData() {
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading')
  const loaded = useRef(false)

  useEffect(() => {
    fetch('/api/data')
      .then((res) => res.json())
      .then((saved) => {
        setData(withDefaults(saved))
        setStatus('saved')
      })
      .catch(() => setStatus('error'))
  }, [])

  useEffect(() => {
    if (!data) return
    // Skip the save triggered by the initial load.
    if (!loaded.current) {
      loaded.current = true
      return
    }
    setStatus('saving')
    const timer = setTimeout(() => {
      fetch('/api/data', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
        .then((res) => setStatus(res.ok ? 'saved' : 'error'))
        .catch(() => setStatus('error'))
    }, SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [data])

  return { data, setData, status }
}
