/**
 * Sidebar — Left panel
 * Shows: uploaded books, recent chats, nav links
 */

import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  BookOpen, MessageSquare, Plus, Trash2,
  FileText, ClipboardList, ChevronRight,
  Loader2, AlertCircle, CheckCircle2, Clock
} from 'lucide-react'
import useStore from '../../store/useStore'
import {
  fetchDocuments, deleteDocument,
  fetchSessions, createSession, deleteSession
} from '../../services/api'
import UploadModal from '../chat/UploadModal'

const STATUS_ICON = {
  ready:      <CheckCircle2 size={12} className="text-green-500" />,
  processing: <Loader2 size={12} className="text-yellow-500 animate-spin" />,
  pending:    <Clock size={12} className="text-gray-400" />,
  error:      <AlertCircle size={12} className="text-red-500" />,
}

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [showUpload, setShowUpload] = useState(false)

  const {
    documents, setDocuments, removeDocument,
    sessions, setSessions, addSession, removeSession,
    activeDocId, setActiveDoc,
    activeSessionId, setActiveSession,
    setMessages,
  } = useStore()

  // ── Fetch on mount ────────────────────────
  useEffect(() => {
    fetchDocuments().then((r) => setDocuments(r.data.documents)).catch(() => {})
    fetchSessions().then((r) => setSessions(r.data)).catch(() => {})
  }, [])

  // ── Poll documents in processing state ───
  useEffect(() => {
    const processing = documents.filter((d) => ['pending', 'processing'].includes(d.status))
    if (!processing.length) return

    const timer = setTimeout(async () => {
      const res = await fetchDocuments()
      setDocuments(res.data.documents)
    }, 3000)
    return () => clearTimeout(timer)
  }, [documents])

  // ── New Chat ──────────────────────────────
  const handleNewChat = async () => {
    if (!activeDocId) return alert('Please select a book first')
    const res = await createSession({ document_id: activeDocId, title: 'New Chat' })
    addSession(res.data)
    setActiveSession(res.data.id)
    setMessages(res.data.id, [])
    navigate('/')
  }

  // ── Delete document ───────────────────────
  const handleDeleteDoc = async (e, id) => {
    e.stopPropagation()
    if (!confirm('Delete this book and all its data?')) return
    await deleteDocument(id)
    removeDocument(id)
    if (activeDocId === id) setActiveDoc(null)
  }

  // ── Delete session ────────────────────────
  const handleDeleteSession = async (e, id) => {
    e.stopPropagation()
    await deleteSession(id)
    removeSession(id)
    if (activeSessionId === id) setActiveSession(null)
  }

  return (
    <>
      <aside className="flex flex-col h-full w-64 bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800">
        
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-5 border-b border-gray-200 dark:border-gray-800">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
            <BookOpen size={16} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">StudyAI</span>
        </div>

        {/* Nav links */}
        <nav className="px-3 pt-4 pb-2 space-y-1">
          <button onClick={() => navigate('/')} className={`sidebar-item ${location.pathname === '/' ? 'active' : ''}`}>
            <MessageSquare size={16} /> Chat
          </button>
          <button onClick={() => navigate('/notes')} className={`sidebar-item ${location.pathname === '/notes' ? 'active' : ''}`}>
            <FileText size={16} /> Notes
          </button>
          <button onClick={() => navigate('/quiz')} className={`sidebar-item ${location.pathname === '/quiz' ? 'active' : ''}`}>
            <ClipboardList size={16} /> Quiz
          </button>
        </nav>

        {/* Upload book button */}
        <div className="px-3 py-2">
          <button
            onClick={() => setShowUpload(true)}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm
                       bg-brand-600 hover:bg-brand-700 text-white font-medium
                       transition-colors duration-150"
          >
            <Plus size={16} /> Upload Book (PDF)
          </button>
        </div>

        {/* Book list */}
        <div className="px-3 py-2 flex-1 overflow-y-auto space-y-4">
          <div>
            <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1 mb-2">
              Books
            </p>
            {documents.length === 0 && (
              <p className="text-xs text-gray-400 px-2 py-4 text-center">
                No books uploaded yet
              </p>
            )}
            {documents.map((doc) => (
              <button
                key={doc.id}
                onClick={() => setActiveDoc(doc.id)}
                className={`sidebar-item group ${activeDocId === doc.id ? 'active' : ''}`}
              >
                <BookOpen size={14} className="shrink-0" />
                <span className="truncate flex-1 text-left text-xs">{doc.original_name}</span>
                <span className="shrink-0">{STATUS_ICON[doc.status]}</span>
                <button
                  onClick={(e) => handleDeleteDoc(e, doc.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-500 transition-opacity"
                >
                  <Trash2 size={12} />
                </button>
              </button>
            ))}
          </div>

          {/* Recent chats */}
          <div>
            <div className="flex items-center justify-between px-1 mb-2">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                Chats
              </p>
              <button onClick={handleNewChat} className="text-brand-600 hover:text-brand-700">
                <Plus size={14} />
              </button>
            </div>
            {sessions.length === 0 && (
              <p className="text-xs text-gray-400 px-2 py-2 text-center">No chats yet</p>
            )}
            {sessions.map((session) => (
              <button
                key={session.id}
                onClick={() => { setActiveSession(session.id); navigate('/') }}
                className={`sidebar-item group ${activeSessionId === session.id ? 'active' : ''}`}
              >
                <MessageSquare size={14} className="shrink-0" />
                <span className="truncate flex-1 text-left text-xs">{session.title}</span>
                <button
                  onClick={(e) => handleDeleteSession(e, session.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-500 transition-opacity"
                >
                  <Trash2 size={12} />
                </button>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {showUpload && <UploadModal onClose={() => setShowUpload(false)} />}
    </>
  )
}
