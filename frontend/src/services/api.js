/**
 * API Service Layer
 * All HTTP calls to the StudyAI backend
 */

import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 120000,   // 2 min — LLM can be slow
})

// ─── Documents ───────────────────────────────

export const uploadDocument = (file, onProgress) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/documents/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => onProgress?.(Math.round((e.loaded / e.total) * 100)),
  })
}

export const fetchDocuments = ()          => api.get('/documents/')
export const fetchDocument  = (id)        => api.get(`/documents/${id}`)
export const deleteDocument = (id)        => api.delete(`/documents/${id}`)

// ─── Chat Sessions ────────────────────────────

export const createSession = (payload)   => api.post('/chat/sessions', payload)
export const fetchSessions = ()          => api.get('/chat/sessions')
export const deleteSession = (id)        => api.delete(`/chat/sessions/${id}`)

// ─── Messages ────────────────────────────────

export const sendMessage   = (payload)   => api.post('/chat/message', payload)
export const fetchMessages = (sessionId) => api.get(`/chat/sessions/${sessionId}/messages`)

// ─── Notes & Quiz ────────────────────────────

export const generateNotes = (doc_id, topic) =>
  api.post('/notes/generate', { document_id: doc_id, topic })

export const generateQuiz  = (doc_id, topic) =>
  api.post('/quiz/generate', { document_id: doc_id, topic })

// ─── Health ──────────────────────────────────

export const healthCheck = () => api.get('/health')

export default api
