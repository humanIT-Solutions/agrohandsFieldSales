import { useCallback, useState } from 'react'
import { getState } from '@/lib/store'
import { readLocation } from '@/lib/location'

/** Sample data has shops near Mysuru, so sample mode answers with a spot beside the shop. */
const sampleFix = async (near) => {
  await new Promise((resolve) => setTimeout(resolve, 700))
  const spot = near || { lat: 12.3052, lng: 76.2889 }
  return { lat: spot.lat + 0.00018, lng: spot.lng - 0.00012, accuracy: 14, at: Date.now() }
}
export const useLocate = () => {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const locate = useCallback(async (near) => {
    setBusy(true)
    setError(null)
    try {
      return await (getState().mode === 'sample' ? sampleFix(near) : readLocation())
    } catch (problem) {
      setError(problem.message)
      return null
    } finally {
      setBusy(false)
    }
  }, [])
  return { busy, error, locate }
}
