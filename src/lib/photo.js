/** A shop photo from the camera, small enough to send on a village connection. */
import { Capacitor } from '@capacitor/core'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'

const MAX_PX = 1000
const QUALITY = 0.6

const pickInBrowser = () => new Promise((resolve) => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.capture = 'environment'
  input.onchange = () => resolve(input.files?.[0] ? URL.createObjectURL(input.files[0]) : null)
  input.oncancel = () => resolve(null)
  input.click()
})
const shrink = async (src) => {
  const image = new Image()
  image.src = src
  await image.decode()
  const scale = Math.min(1, MAX_PX / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', QUALITY)
}
/** Resolves a JPEG data URL, or null when the person cancels. */
export const takePhoto = async () => {
  if (!Capacitor.isNativePlatform()) {
    const src = await pickInBrowser()
    return src ? shrink(src) : null
  }
  try {
    const photo = await Camera.getPhoto({ source: CameraSource.Camera, resultType: CameraResultType.Uri, quality: 80, saveToGallery: false })
    return await shrink(photo.webPath)
  } catch (error) {
    if (/cancel/i.test(error?.message || '')) return null
    throw new Error('The camera did not open. Allow the camera in phone settings, then try again.')
  }
}
