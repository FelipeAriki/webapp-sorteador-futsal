import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/standard.css'
import './estilo.css'
import App from './App.jsx'
import './pwa.js'

// As camisas 3D são desenhadas com a fonte: espera por ela, mas abre mesmo se falhar ou demorar
const fonte = document.fonts.load('800 100px "Archivo Variable"', 'ABCD').catch(() => {})
Promise.race([fonte, new Promise(ok => setTimeout(ok, 1500))])
  .then(() => createRoot(document.getElementById('root')).render(<App />))
