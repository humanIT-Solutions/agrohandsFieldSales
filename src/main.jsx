import { createRoot } from 'react-dom/client'
import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-ext-400.css'
import '@fontsource/poppins/latin-ext-500.css'
import '@fontsource/poppins/latin-ext-600.css'
import './styles/app.css'
import App from './App'
import { outbox, startApp } from './data/store'
import { setUpPhone } from './lib/native'

startApp().then(() => {
  createRoot(document.getElementById('root')).render(<App />)
  setUpPhone({ onOnline: outbox.flush })
})
