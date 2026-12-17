import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/outfit/600.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import '../stil.css'
import { Scaneaza } from './Scaneaza'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div className="shell">
      <header className="antet"><a className="marca scan-acasa" href="./">Expozom</a><span className="prototip">Prototip</span></header>
      <main className="continut"><Scaneaza /></main>
    </div>
  </StrictMode>,
)
