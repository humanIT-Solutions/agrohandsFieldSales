/** Distance and check-in rules. Same rules as the ERP's bank visits (banks.controller.js). */
const EARTH_M = 6371000
const rad = (deg) => (deg * Math.PI) / 180

export const distanceM = (from, to) => {
  if (from?.lat == null || to?.lat == null) return null
  const dLat = rad(to.lat - from.lat)
  const dLng = rad(to.lng - from.lng)
  const half = Math.sin(dLat / 2) ** 2 + Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_M * Math.atan2(Math.sqrt(half), Math.sqrt(Math.max(0, 1 - half)))
}

export const CHECK_IN_RADIUS_M = 100
export const WEAK_GPS_M = 200

/** Inside 100 m plus whatever the phone says its own error is. A pass on weak GPS is kept but marked. */
export const checkPosition = (fix, shop) => {
  const distance = distanceM(fix, shop)
  if (distance == null) return { ok: false, distance: null, allowed: CHECK_IN_RADIUS_M, weakGps: false }
  const accuracy = Number.isFinite(fix.accuracy) && fix.accuracy > 0 ? fix.accuracy : 0
  const allowed = CHECK_IN_RADIUS_M + accuracy
  const ok = distance <= allowed
  return { ok, distance: Math.round(distance), allowed: Math.round(allowed), weakGps: ok && accuracy > WEAK_GPS_M }
}

/** Straight-line length of a path in metres: a floor on what was driven, never the road distance. */
export const pathLengthM = (points) => points.slice(1)
  .reduce((sum, point, index) => sum + (distanceM(points[index], point) || 0), 0)
