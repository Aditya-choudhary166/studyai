/**
 * NotesPage — Generate AI study notes from uploaded books
 */

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { FileText, Loader2, Copy, Check } from 'lucide-react'
import Sidebar from '../components/layout/Sidebar'
import Topbar from '../components/layout/Topbar'
import useStore from '../store/useStore'
import { generateNotes } from '../services/api'

export default function NotesPage() {
  const { sidebarOpen, activeDocId, documents } = useStore()
  const activeDoc = documents.find((d) => d.id === activeDocId)
  const [topic, setTopic] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const handleGenerate = async () => {
    if (!activeDocId) return alert('Please select a book first')
    setLoading(true)
    setError('')
    try {
      const res = await generateNotes(activeDocId, topic || undefined)
      setNotes(res.data.notes)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate notes')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(notes)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {sidebarOpen && <Sidebar />}
      <div className="flex flex-col flex-1 min-w-0">
        <Topbar />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">

            <div className="flex items-center gap-3">
              <FileText size={24} className="text-brand-600" />
              <h1 className="text-2xl font-bold">Study Notes Generator</h1>
            </div>

            {!activeDocId ? (
              <p className="text-gray-400">Select a book from the sidebar to generate notes.</p>
            ) : (
              <>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Topic (optional, e.g. 'Chapter 3: Newton's Laws')"
                    className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700
                               bg-white dark:bg-gray-900 text-sm outline-none
                               focus:border-brand-500 transition-colors"
                  />
                  <button
                    onClick={handleGenerate}
                    disabled={loading || activeDoc?.status !== 'ready'}
                    className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50
                               text-white text-sm font-medium rounded-xl transition-colors flex items-center gap-2"
                  >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : null}
                    {loading ? 'Generating…' : 'Generate Notes'}
                  </button>
                </div>

                {error && <p className="text-red-500 text-sm">{error}</p>}

                {notes && (
                  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-semibold">Generated Notes</h2>
                      <button onClick={handleCopy} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600">
                        {copied ? <Check size={13} className="text-green-500" /> : <Copy size={13} />}
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{notes}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
