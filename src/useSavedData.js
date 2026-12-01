import { useEffect, useState } from 'react'
import { withDefaults } from './lib/defaults.js'
import { load, save } from './lib/storage.js'

/**
 * Vizier's data, loaded from browser storage and saved back whenever it changes.
 * Also exports it to / restores it from a plain vizier.json file.
 *
 * error: a message to show the user, or null if all is well.
 */
export function useSavedData() {
  const [data, setData] = useState(() => withDefaults(load()))
  const [error, setError] = useState(null)

  useEffect(() => {
    try {
      save(data)
      setError(null)
    } catch {
      setError('Could not save — browser storage is full or blocked')
    }
  }, [data])

  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: 'vizier.json' }).click()
    URL.revokeObjectURL(url)
  }

  const restoreFile = async (file) => {
    if (!file || (data.people.length && !confirm(`Replace all your current data with ${file.name}?`))) return
    try {
      const saved = JSON.parse(await file.text())
      if (!Array.isArray(saved?.people)) throw new Error()
      setData(withDefaults(saved))
    } catch {
      setError(`${file.name} isn't a Vizier export`)
    }
  }

  return { data, setData, error, exportFile, restoreFile }
}
