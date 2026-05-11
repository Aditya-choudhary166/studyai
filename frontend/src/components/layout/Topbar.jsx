/**
 * Topbar — Shows active book, theme toggle, sidebar toggle
 */

import { Sun, Moon, Menu, BookOpen } from 'lucide-react'
import useStore from '../../store/useStore'

export default function Topbar() {
  const { darkMode, toggleDark, toggleSidebar, documents, activeDocId } = useStore()
  const activeDoc = documents.find((d) => d.id === activeDocId)

  return (
    <header className="h-14 flex items-center justify-between px-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 shrink-0">
      
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          aria-label="Toggle sidebar"
        >
          <Menu size={18} />
        </button>

        {activeDoc ? (
          <div className="flex items-center gap-2 text-sm">
            <BookOpen size={15} className="text-brand-600" />
            <span className="font-medium text-gray-800 dark:text-gray-200 truncate max-w-[200px]">
              {activeDoc.original_name}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium
              ${activeDoc.status === 'ready'      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                activeDoc.status === 'processing' ? 'bg-yellow-100 text-yellow-700' :
                'bg-gray-100 text-gray-500'}`}>
              {activeDoc.status}
            </span>
          </div>
        ) : (
          <span className="text-sm text-gray-400">No book selected</span>
        )}
      </div>

      {/* Theme toggle */}
      <button
        onClick={toggleDark}
        className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        aria-label="Toggle theme"
      >
        {darkMode ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </header>
  )
}
