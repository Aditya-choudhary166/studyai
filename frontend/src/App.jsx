import { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import useStore from './store/useStore'
import ChatPage from './pages/ChatPage'
import NotesPage from './pages/NotesPage'
import QuizPage from './pages/QuizPage'

export default function App() {
  const darkMode = useStore((s) => s.darkMode)

  // Sync dark mode class on mount
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors">
      <Routes>
        <Route path="/"       element={<ChatPage />} />
        <Route path="/notes"  element={<NotesPage />} />
        <Route path="/quiz"   element={<QuizPage />} />
      </Routes>
    </div>
  )
}
