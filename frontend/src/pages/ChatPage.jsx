/**
 * ChatPage — Main chat interface
 * Layout: Sidebar | Topbar + Messages + Input
 */

import { useEffect, useRef, useState } from 'react'
import { BookOpen, MessageSquare, Plus } from 'lucide-react'
import Sidebar from '../components/layout/Sidebar'
import Topbar from '../components/layout/Topbar'
import ChatMessage from '../components/chat/ChatMessage'
import ChatInput from '../components/chat/ChatInput'
import useStore from '../store/useStore'
import {
  createSession, sendMessage,
  fetchMessages, fetchSessions
} from '../services/api'

export default function ChatPage() {
  const bottomRef = useRef()
  const {
    sidebarOpen, activeDocId, activeSessionId,
    setActiveSession, addSession,
    isThinking, setThinking,
    messagesBySession, addMessage, setMessages,
    sessions, setSessions, documents,
  } = useStore()

  const messages = messagesBySession[activeSessionId] || []
  const activeDoc = documents.find((d) => d.id === activeDocId)

  // ── Load sessions on mount ──────────────────
  useEffect(() => {
    fetchSessions().then((r) => setSessions(r.data)).catch(() => {})
  }, [])

  // ── Load messages when session changes ──────
  useEffect(() => {
    if (!activeSessionId) return
    fetchMessages(activeSessionId)
      .then((r) => setMessages(activeSessionId, r.data))
      .catch(() => {})
  }, [activeSessionId])

  // ── Auto-scroll ─────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isThinking])

  // ── Send message ────────────────────────────
  const handleSend = async (text) => {
    if (!activeDocId) return alert('Please select a book from the sidebar first.')

    // Ensure we have a session
    let sessionId = activeSessionId
    if (!sessionId) {
      const res = await createSession({ document_id: activeDocId, title: text.slice(0, 50) })
      addSession(res.data)
      setActiveSession(res.data.id)
      sessionId = res.data.id
    }

    // Optimistically add user message
    const userMsg = { id: Date.now(), role: 'user', content: text, sources: [] }
    addMessage(sessionId, userMsg)
    setThinking(true)

    try {
      const res = await sendMessage({
        session_id: sessionId,
        content: text,
        document_id: activeDocId,
      })
      addMessage(sessionId, res.data.message)
    } catch (err) {
      const errMsg = {
        id: Date.now() + 1,
        role: 'assistant',
        content: `❌ Error: ${err.response?.data?.detail || 'Something went wrong. Please try again.'}`,
        sources: [],
      }
      addMessage(sessionId, errMsg)
    } finally {
      setThinking(false)
    }
  }

  // ── Empty state: no book selected ──────────
  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center h-full gap-6 text-center px-6">
      <div className="w-16 h-16 bg-brand-50 dark:bg-brand-900/30 rounded-2xl flex items-center justify-center">
        <BookOpen size={28} className="text-brand-600" />
      </div>
      <div>
        <h2 className="text-xl font-bold mb-2">Start studying smarter</h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm max-w-xs">
          Upload your textbook as a PDF and ask any question. AI will answer only from your book.
        </p>
      </div>
      {activeDocId && activeDoc?.status === 'processing' && (
        <p className="text-sm text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 px-4 py-2 rounded-xl">
          ⏳ Your book is still processing. Start a chat once it's ready.
        </p>
      )}
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden">
      
      {/* Sidebar */}
      {sidebarOpen && <Sidebar />}

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        <Topbar />

        {/* Messages area */}
        <main className="flex-1 overflow-y-auto">
          {!activeDocId || messages.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              {isThinking && <ChatMessage message={{ role: 'assistant' }} isTyping />}
              <div ref={bottomRef} />
            </div>
          )}
        </main>

        {/* Input bar */}
        {activeDocId && activeDoc?.status === 'ready' && (
          <div className="px-4 py-4 max-w-3xl mx-auto w-full">
            <ChatInput onSend={handleSend} disabled={isThinking} />
            <p className="text-center text-xs text-gray-400 mt-2">
              AI answers only from your uploaded book · Powered by Ollama
            </p>
          </div>
        )}

        {activeDocId && activeDoc?.status === 'processing' && (
          <div className="px-4 py-4 text-center text-sm text-yellow-600 dark:text-yellow-400">
            ⏳ Processing your book… This may take a minute.
          </div>
        )}
      </div>
    </div>
  )
}
