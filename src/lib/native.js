/** The few things only the phone shell does: splash screen, Back button, sending again when signal returns. */
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { Network } from '@capacitor/network'
import { SplashScreen } from '@capacitor/splash-screen'

export const setUpPhone = ({ onOnline }) => {
  Network.addListener('networkStatusChange', ({ connected }) => { if (connected) onOnline() })
  if (!Capacitor.isNativePlatform()) return
  SplashScreen.hide()
  App.addListener('resume', onOnline)
  App.addListener('backButton', ({ canGoBack }) => {
    const atHome = ['', '#/', '#/home'].includes(window.location.hash)
    if (canGoBack && !atHome) window.history.back()
    else App.minimizeApp()
  })
}
