import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './pages/App'
import '@fontsource-variable/dm-sans'
import './styles/app.css'

registerSW({ immediate: true })
createRoot(document.getElementById('root')!).render(<App />)
