import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import AdminLayout from './components/admin/AdminLayout'
import AdminLoginPage from './pages/AdminLoginPage'
import AdminRegisterPage from './pages/AdminRegisterPage'
import HomePage from './pages/HomePage'
import MyQuizzesPage from './pages/MyQuizzesPage'
import PickNicknamePage from './pages/PickNicknamePage'
import PlayPage from './pages/PlayPage'
import QuizEditorPage from './pages/QuizEditorPage'
import ResultsPage from './pages/ResultsPage'

// Loaded only when a host opens it: it brings the SignalR client, which players don't need.
const HostSessionPage = lazy(() => import('./pages/HostSessionPage'))

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/join/:code" element={<PickNicknamePage />} />
      <Route path="/play/:code" element={<PlayPage />} />

      {/* AdminLayout sends signed-out visitors to /admin/login */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin/register" element={<AdminRegisterPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<MyQuizzesPage />} />
        <Route path="quizzes/new" element={<QuizEditorPage />} />
        <Route path="quizzes/:id/edit" element={<QuizEditorPage />} />
        <Route path="results" element={<ResultsPage />} />
      </Route>
      <Route
        path="/host/:code"
        element={
          <Suspense fallback={<div className="min-h-svh bg-night" />}>
            <HostSessionPage />
          </Suspense>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
