import { Navigate, Route, Routes } from 'react-router'
import HomePage from './pages/HomePage'
import PickNicknamePage from './pages/PickNicknamePage'
import PlayPage from './pages/PlayPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/join/:code" element={<PickNicknamePage />} />
      {/* Lobby → get ready → questions… all on one page, switched by game phase */}
      <Route path="/play/:code" element={<PlayPage />} />
      {/* Unknown URLs go back to the home page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
