/**
 * UploadModal — Drag-and-drop PDF uploader with progress bar
 */

import { useState, useRef } from 'react'
import { X, Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react'
import { uploadDocument } from '../../services/api'
import useStore from '../../store/useStore'

export default function UploadModal({ onClose }) {
  const [dragging, setDragging] = useState(false)
  const [files, setFiles] = useState([])        // { file, progress, status, docId }
  const inputRef = useRef()
  const { addDocument, updateDocument, setActiveDoc } = useStore()

  const handleFiles = (fileList) => {
    const pdfs = Array.from(fileList).filter((f) => f.type === 'application/pdf')
    if (!pdfs.length) return alert('Please select PDF files only')
    setFiles(pdfs.map((f) => ({ file: f, progress: 0, status: 'pending', id: Math.random() })))
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  const uploadAll = async () => {
    for (let i = 0; i < files.length; i++) {
      const item = files[i]
      setFiles((prev) => prev.map((f, idx) => idx === i ? { ...f, status: 'uploading' } : f))

      try {
        const res = await uploadDocument(item.file, (progress) => {
          setFiles((prev) => prev.map((f, idx) => idx === i ? { ...f, progress } : f))
        })
        const doc = res.data
        addDocument(doc)
        setActiveDoc(doc.id)
        setFiles((prev) => prev.map((f, idx) => idx === i ? { ...f, status: 'done', progress: 100 } : f))
      } catch (err) {
        setFiles((prev) => prev.map((f, idx) =>
          idx === i ? { ...f, status: 'error', error: err.response?.data?.detail || 'Upload failed' } : f
        ))
      }
    }
  }

  const allDone = files.length > 0 && files.every((f) => f.status === 'done')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-slide-up">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-semibold text-lg">Upload Book (PDF)</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">

          {/* Drop zone */}
          {!files.length && (
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all
                ${dragging
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                  : 'border-gray-300 dark:border-gray-700 hover:border-brand-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
            >
              <Upload size={36} className="mx-auto text-gray-400 mb-3" />
              <p className="font-medium text-gray-700 dark:text-gray-300">Drop PDFs here</p>
              <p className="text-xs text-gray-400 mt-1">or click to browse (max 50 MB)</p>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf"
                multiple
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>
          )}

          {/* File list with progress */}
          {files.map((item, i) => (
            <div key={item.id} className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <FileText size={16} className="text-brand-600 shrink-0" />
                <span className="text-sm truncate flex-1">{item.file.name}</span>
                {item.status === 'done'  && <CheckCircle size={16} className="text-green-500 shrink-0" />}
                {item.status === 'error' && <AlertCircle size={16} className="text-red-500 shrink-0" />}
              </div>
              {item.status === 'uploading' && (
                <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-600 rounded-full transition-all duration-300"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              )}
              {item.status === 'done' && (
                <p className="text-xs text-green-600">Uploaded! Processing in background…</p>
              )}
              {item.status === 'error' && (
                <p className="text-xs text-red-500">{item.error}</p>
              )}
            </div>
          ))}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            {!allDone && files.length > 0 && (
              <button
                onClick={uploadAll}
                disabled={files.some((f) => f.status === 'uploading')}
                className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700
                           text-white text-sm font-medium disabled:opacity-50 transition-colors"
              >
                {files.some((f) => f.status === 'uploading') ? 'Uploading…' : 'Upload'}
              </button>
            )}
            {allDone && (
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-700
                           text-white text-sm font-medium transition-colors"
              >
                Done ✓
              </button>
            )}
            {!files.length && (
              <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-sm">
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
