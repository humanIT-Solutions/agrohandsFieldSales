/**
 * One location reading, taken only when the person presses a button (start day, check in, check out,
 * save a shop's location, end day). The app never follows them in the background.
 */
import { Capacitor } from '@capacitor/core'
import { Geolocation } from '@capacitor/geolocation'

const WARM_UP_MS = 10000
const GOOD_ENOUGH_M = 50

const MESSAGES = {
  denied: 'Location is off for this app. Allow it in phone settings, then try again.',
  none: 'No GPS signal here. Step outside or near a window, then try again.',
}

/** The first fix is usually the worst one: watch for up to 10 seconds and keep the best. */
export const readLocation = async () => {
  if (Capacitor.isNativePlatform()) {
    let status
    try {
      status = await Geolocation.requestPermissions({ permissions: ['location'] })
    } catch {
      throw new Error(MESSAGES.denied) // Android throws when the phone's location switch is off
    }
    if (status.location === 'denied' && status.coarseLocation !== 'granted') throw new Error(MESSAGES.denied)
  }
  return new Promise((resolve, reject) => {
    let best = null
    let watchId
    let done = false
    const stop = () => { if (watchId != null) Geolocation.clearWatch({ id: watchId }) }
    const finish = (error) => {
      if (done) return
      done = true
      clearTimeout(timer)
      stop()
      if (best) resolve(best)
      else reject(new Error(error || MESSAGES.none))
    }
    const timer = setTimeout(() => finish(), WARM_UP_MS)
    Geolocation.watchPosition({ enableHighAccuracy: true, timeout: WARM_UP_MS, maximumAge: 0 }, (position, error) => {
      if (error) {
        if (error.code === 1) finish(MESSAGES.denied)
        return
      }
      const { latitude, longitude, accuracy } = position.coords
      if (!best || accuracy < best.accuracy) {
        best = { lat: latitude, lng: longitude, accuracy: Math.round(accuracy), at: Date.now() }
      }
      if (best.accuracy <= GOOD_ENOUGH_M) finish()
    }).then((id) => { watchId = id; if (done) stop() }).catch((error) => finish(error?.message))
  })
}
