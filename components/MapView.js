import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const TILES = process.env.NEXT_PUBLIC_MAP_TILES || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const icon = (pin) => L.divIcon({
  className: '', iconSize: [30, 30], iconAnchor: pin.kind === 'end' ? [15, 15] : [15, 34],
  html: `<div class="pin ${pin.kind ? `is-${pin.kind}` : ''}"><span>${String(pin.text ?? '').replace(/[^\w]/g, '')}</span></div>`,
})
/** pins: [{ id, lat, lng, text, kind, title, onClick }]; path: [{ lat, lng }] in the order driven. */
export default function MapView({ pins, path = [], height, label }) {
  const holder = useRef(null)
  const map = useRef(null)
  const layer = useRef(null)
  useEffect(() => {
    map.current = L.map(holder.current, { zoomControl: false, attributionControl: true }).setView([12.36, 76.28], 10)
    map.current.attributionControl.setPrefix(false)
    L.tileLayer(TILES, { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map.current)
    layer.current = L.layerGroup().addTo(map.current)
    const watch = new ResizeObserver(() => map.current?.invalidateSize())
    watch.observe(holder.current)
    return () => { watch.disconnect(); map.current.remove(); map.current = null }
  }, [])
  const key = JSON.stringify([pins.map(({ id, lat, lng, text, kind }) => [id, lat, lng, text, kind]), path.map(({ lat, lng }) => [lat, lng])])
  useEffect(() => {
    layer.current.clearLayers()
    if (path.length > 1) L.polyline(path.map((point) => [point.lat, point.lng]), { color: '#1d5a21', weight: 4, opacity: 0.85, dashArray: '2 9' }).addTo(layer.current)
    for (const pin of pins) {
      const marker = L.marker([pin.lat, pin.lng], { icon: icon(pin), title: pin.title, alt: pin.title, keyboard: Boolean(pin.onClick) }).addTo(layer.current)
      if (pin.onClick) marker.on('click', pin.onClick)
    }
    const spots = [...pins, ...path].map((point) => [point.lat, point.lng])
    if (spots.length) map.current.fitBounds(spots, { padding: [36, 40], maxZoom: 15, animate: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key holds every pin and path value that is drawn
  }, [key])
  return <div className="map" style={{ height }}><div ref={holder} role="region" aria-label={label} style={{ height: '100%' }} /></div>
}
