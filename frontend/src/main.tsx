import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import PlayerSessionProvider from './context/PlayerSessionProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <PlayerSessionProvider>
        <App />
      </PlayerSessionProvider>
    </BrowserRouter>
  </StrictMode>,
)
