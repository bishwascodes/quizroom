import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import PlayerSessionProvider from './context/PlayerSessionProvider.tsx'

// One cache for the whole app. Data fetched from the backend (rooms, …) lives here.
const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <PlayerSessionProvider>
          <App />
        </PlayerSessionProvider>
      </BrowserRouter>
      {/* Floating cache inspector; only included in `npm run dev`, not in builds */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>,
)
