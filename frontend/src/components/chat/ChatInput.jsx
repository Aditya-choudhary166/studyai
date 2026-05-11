/**
 * ChatInput — Message input bar with auto-resize textarea
 */

import { useRef, useState, useEffect } from 'react'
import { Send } from 'lucide-react'

export default function ChatInput({ onSend, disabled }) {
  const [value, setValue] = useState('')
  const textareaRef = useRef()

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current
    if (ta) {
      ta.style.height = 'auto'
      ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'
    }
  }, [value])

  const handleSend = () => {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex items-end gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3 shadow-sm">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder={disabled ? 'Waiting for AI…' : 'Ask a question from the book…'}
        rows={1}
        className="flex-1 resize-none bg-transparent outline-none text-sm
                   placeholder:text-gray-400 dark:placeholder:text-gray-500
                   disabled:opacity-50 leading-relaxed"
      />
      <button
        onClick={handleSend}
        disabled={!value.trim() || disabled}
        className="w-9 h-9 flex items-center justify-center rounded-xl
                   bg-brand-600 hover:bg-brand-700 disabled:bg-gray-200
                   dark:disabled:bg-gray-700 text-white disabled:text-gray-400
                   transition-all duration-150 shrink-0"
      >
        <Send size={16} />
      </button>
    </div>
  )
}
