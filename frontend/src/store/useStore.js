/**
 * Global Zustand Store
 * Manages: documents, chat sessions, messages, theme
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useStore = create(
  persist(
    (set, get) => ({
      // ─── Theme ───────────────────────────────
      darkMode: false,
      toggleDark: () => {
        const next = !get().darkMode
        set({ darkMode: next })
        document.documentElement.classList.toggle('dark', next)
      },

      // ─── Documents ───────────────────────────
      documents: [],
      setDocuments: (docs) => set({ documents: docs }),
      addDocument: (doc) => set((s) => ({ documents: [doc, ...s.documents] })),
      updateDocument: (id, patch) =>
        set((s) => ({
          documents: s.documents.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        })),
      removeDocument: (id) =>
        set((s) => ({ documents: s.documents.filter((d) => d.id !== id) })),

      // ─── Active Document ─────────────────────
      activeDocId: null,
      setActiveDoc: (id) => set({ activeDocId: id }),

      // ─── Chat Sessions ───────────────────────
      sessions: [],
      setSessions: (sessions) => set({ sessions }),
      addSession: (session) => set((s) => ({ sessions: [session, ...s.sessions] })),
      updateSession: (id, patch) =>
        set((s) => ({
          sessions: s.sessions.map((se) => (se.id === id ? { ...se, ...patch } : se)),
        })),
      removeSession: (id) =>
        set((s) => ({ sessions: s.sessions.filter((se) => se.id !== id) })),

      // ─── Active Session ──────────────────────
      activeSessionId: null,
      setActiveSession: (id) => set({ activeSessionId: id }),

      // ─── Messages ────────────────────────────
      messagesBySession: {},       // { sessionId: Message[] }
      setMessages: (sessionId, messages) =>
        set((s) => ({ messagesBySession: { ...s.messagesBySession, [sessionId]: messages } })),
      addMessage: (sessionId, message) =>
        set((s) => ({
          messagesBySession: {
            ...s.messagesBySession,
            [sessionId]: [...(s.messagesBySession[sessionId] || []), message],
          },
        })),

      // ─── Loading State ───────────────────────
      isThinking: false,
      setThinking: (val) => set({ isThinking: val }),

      // ─── Sidebar ─────────────────────────────
      sidebarOpen: true,
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
    }),
    {
      name: 'studyai-store',
      partialize: (s) => ({ darkMode: s.darkMode, activeDocId: s.activeDocId }),
    }
  )
)

export default useStore
