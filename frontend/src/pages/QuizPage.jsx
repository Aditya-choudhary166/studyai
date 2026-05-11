/**
 * QuizPage — AI-generated MCQ quiz from uploaded books
 */

import { useState } from 'react'
import { ClipboardList, Loader2, CheckCircle, XCircle } from 'lucide-react'
import Sidebar from '../components/layout/Sidebar'
import Topbar from '../components/layout/Topbar'
import useStore from '../store/useStore'
import { generateQuiz } from '../services/api'

export default function QuizPage() {
  const { sidebarOpen, activeDocId, documents } = useStore()
  const activeDoc = documents.find((d) => d.id === activeDocId)
  const [topic, setTopic] = useState('')
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState({})   // { qIndex: optionText }
  const [revealed, setRevealed] = useState(false)

  const handleGenerate = async () => {
    if (!activeDocId) return alert('Please select a book first')
    setLoading(true)
    setError('')
    setSelected({})
    setRevealed(false)
    try {
      const res = await generateQuiz(activeDocId, topic || undefined)
      setQuestions(res.data.questions)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate quiz')
    } finally {
      setLoading(false)
    }
  }

  const score = revealed
    ? questions.filter((q, i) => selected[i] === q.answer).length
    : 0

  return (
    <div className="flex h-screen overflow-hidden">
      {sidebarOpen && <Sidebar />}
      <div className="flex flex-col flex-1 min-w-0">
        <Topbar />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">

            <div className="flex items-center gap-3">
              <ClipboardList size={24} className="text-brand-600" />
              <h1 className="text-2xl font-bold">Quiz Generator</h1>
            </div>

            {!activeDocId ? (
              <p className="text-gray-400">Select a book from the sidebar to generate a quiz.</p>
            ) : (
              <>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Topic (optional, e.g. 'Photosynthesis')"
                    className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700
                               bg-white dark:bg-gray-900 text-sm outline-none focus:border-brand-500 transition-colors"
                  />
                  <button
                    onClick={handleGenerate}
                    disabled={loading || activeDoc?.status !== 'ready'}
                    className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50
                               text-white text-sm font-medium rounded-xl transition-colors flex items-center gap-2"
                  >
                    {loading && <Loader2 size={16} className="animate-spin" />}
                    {loading ? 'Generating…' : 'Generate Quiz'}
                  </button>
                </div>

                {error && <p className="text-red-500 text-sm">{error}</p>}

                {questions.length > 0 && (
                  <div className="space-y-6">
                    {questions.map((q, qi) => (
                      <div key={qi} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
                        <p className="font-medium text-sm mb-3">
                          {qi + 1}. {q.question}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((opt) => {
                            const isSelected = selected[qi] === opt
                            const isCorrect  = opt === q.answer
                            let cls = 'border border-gray-200 dark:border-gray-700'
                            if (revealed) {
                              if (isCorrect) cls = 'border-green-500 bg-green-50 dark:bg-green-900/20'
                              else if (isSelected) cls = 'border-red-400 bg-red-50 dark:bg-red-900/20'
                            } else if (isSelected) {
                              cls = 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                            }
                            return (
                              <button
                                key={opt}
                                disabled={revealed}
                                onClick={() => setSelected((prev) => ({ ...prev, [qi]: opt }))}
                                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm transition-all ${cls}
                                           hover:border-brand-400 disabled:cursor-default flex items-center justify-between`}
                              >
                                <span>{opt}</span>
                                {revealed && isCorrect && <CheckCircle size={16} className="text-green-500" />}
                                {revealed && isSelected && !isCorrect && <XCircle size={16} className="text-red-500" />}
                              </button>
                            )
                          })}
                        </div>
                        {revealed && q.explanation && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-3 italic">
                            💡 {q.explanation}
                          </p>
                        )}
                      </div>
                    ))}

                    {!revealed ? (
                      <button
                        onClick={() => setRevealed(true)}
                        className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-xl transition-colors"
                      >
                        Submit & Reveal Answers
                      </button>
                    ) : (
                      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-2xl p-5 text-center">
                        <p className="text-2xl font-bold text-green-700 dark:text-green-400">
                          {score} / {questions.length}
                        </p>
                        <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                          {score === questions.length ? '🎉 Perfect score!' : score >= questions.length / 2 ? '👍 Good job!' : '📚 Keep studying!'}
                        </p>
                        <button onClick={handleGenerate} className="mt-4 px-5 py-2 text-sm bg-green-600 text-white rounded-xl hover:bg-green-700">
                          New Quiz
                        </button>
                      </div>
                    )}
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
