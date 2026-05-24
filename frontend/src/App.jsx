import axios from 'axios'
import { useRef, useState } from 'react'

const API_URL = 'http://localhost:8000'

function CircularScore({ score }) {
  const radius = 70
  const stroke = 10
  const inner = radius - stroke * 2
  const circumference = inner * 2 * Math.PI
  const offset = circumference - (score / 100) * circumference
  const color = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444'

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={radius * 2} height={radius * 2}>
        <circle
          cx={radius}
          cy={radius}
          r={inner}
          fill="transparent"
          stroke="#334155"
          strokeWidth={stroke}
        />
        <circle
          cx={radius}
          cy={radius}
          r={inner}
          fill="transparent"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{
            transform: 'rotate(-90deg)',
            transformOrigin: '50% 50%',
            transition: 'stroke-dashoffset 0.8s ease',
          }}
        />
        <text
          x="50%"
          y="50%"
          dominantBaseline="middle"
          textAnchor="middle"
          fontSize="26"
          fontWeight="bold"
          fill={color}
        >
          {score}
        </text>
      </svg>
      <span className="text-slate-400 text-sm tracking-wide">out of 100</span>
    </div>
  )
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
    >
      {copied ? (
        <>
          <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Copied
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copy
        </>
      )}
    </button>
  )
}

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'resume', label: 'Resume' },
  { id: 'cover-letter', label: 'Cover Letter' },
  { id: 'skill-gaps', label: 'Skill Gaps' },
]

export default function App() {
  const [apiKey, setApiKey] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [resumeFile, setResumeFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [results, setResults] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const fileInputRef = useRef(null)

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file && file.type === 'application/pdf') {
      setResumeFile(file)
      setError(null)
    } else {
      setError('Please upload a valid PDF file.')
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.type === 'application/pdf') {
      setResumeFile(file)
      setError(null)
    } else {
      setError('Please drop a valid PDF file.')
    }
  }

  const handleAnalyze = async () => {
    if (!apiKey.trim()) return setError('Please enter your Anthropic API key.')
    if (!resumeFile) return setError('Please upload your resume as a PDF.')
    if (!jobDescription.trim()) return setError('Please paste the job description.')

    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('resume', resumeFile)
    formData.append('job_description', jobDescription)
    formData.append('api_key', apiKey)

    try {
      const { data } = await axios.post(`${API_URL}/analyze`, formData)
      setResults(data)
      setActiveTab('overview')
    } catch (err) {
      setError(err.response?.data?.detail ?? 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 px-8 py-4 flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-sm font-bold">AI</div>
        <div>
          <h1 className="text-lg font-semibold leading-tight">Job Application Assistant</h1>
          <p className="text-slate-500 text-xs">AI-powered resume analysis &amp; cover letter generator</p>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel */}
        <aside className="w-96 shrink-0 border-r border-slate-800 flex flex-col gap-5 p-6 overflow-y-auto">
          {/* API Key */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Anthropic API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-ant-..."
              className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-600 outline-none transition-colors"
            />
          </div>

          {/* Resume Upload */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Resume PDF</label>
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                resumeFile
                  ? 'border-emerald-600 bg-emerald-950/30'
                  : 'border-slate-700 hover:border-indigo-600 hover:bg-indigo-950/20'
              }`}
            >
              {resumeFile ? (
                <>
                  <div className="text-2xl mb-1">✅</div>
                  <p className="text-emerald-400 font-medium text-sm truncate">{resumeFile.name}</p>
                  <p className="text-slate-500 text-xs mt-0.5">Click to replace</p>
                </>
              ) : (
                <>
                  <div className="text-2xl mb-1">📄</div>
                  <p className="text-slate-400 text-sm">Drop your PDF here</p>
                  <p className="text-slate-600 text-xs mt-0.5">or click to browse</p>
                </>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Job Description */}
          <div className="space-y-1.5 flex-1">
            <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Job Description</label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the full job description here…"
              className="w-full h-52 bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-600 outline-none resize-none transition-colors"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="flex gap-2 bg-red-950/60 border border-red-800 rounded-lg p-3 text-red-300 text-sm">
              <span className="shrink-0">⚠</span>
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full py-3 rounded-xl font-semibold text-sm transition-all bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Analyzing with Claude…
              </span>
            ) : (
              'Analyze Application'
            )}
          </button>
        </aside>

        {/* Right Panel */}
        <main className="flex-1 overflow-y-auto p-8">
          {!results ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 select-none">
              <div className="text-6xl mb-4">🚀</div>
              <p className="text-xl font-medium text-slate-500">Ready to analyze</p>
              <p className="text-sm mt-1">Fill in the left panel and hit Analyze</p>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              {/* Tab Bar */}
              <div className="flex gap-1 bg-slate-800 p-1 rounded-xl mb-8 w-fit">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                      activeTab === tab.id
                        ? 'bg-indigo-600 text-white shadow-lg'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Overview */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="bg-slate-800 rounded-2xl p-8 flex flex-col items-center gap-4 border border-slate-700">
                    <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Match Score</h2>
                    <CircularScore score={results.match_score} />
                    <div
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        results.match_score >= 70
                          ? 'bg-emerald-900/50 text-emerald-400'
                          : results.match_score >= 50
                          ? 'bg-amber-900/50 text-amber-400'
                          : 'bg-red-900/50 text-red-400'
                      }`}
                    >
                      {results.match_score >= 70 ? 'Strong Match' : results.match_score >= 50 ? 'Moderate Match' : 'Weak Match'}
                    </div>
                  </div>

                  <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
                    <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-3">Match Reasoning</h2>
                    <p className="text-slate-300 leading-relaxed">{results.match_reasoning}</p>
                  </div>
                </div>
              )}

              {/* Resume */}
              {activeTab === 'resume' && (
                <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Rewritten Summary</h2>
                    <CopyButton text={results.rewritten_summary} />
                  </div>
                  <div className="bg-slate-900 rounded-xl p-5 border border-slate-700">
                    <p className="text-slate-300 leading-relaxed">{results.rewritten_summary}</p>
                  </div>
                  <p className="text-slate-600 text-xs mt-3">Copy and paste this as your resume summary section.</p>
                </div>
              )}

              {/* Cover Letter */}
              {activeTab === 'cover-letter' && (
                <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Cover Letter</h2>
                    <CopyButton text={results.cover_letter} />
                  </div>
                  <div className="bg-slate-900 rounded-xl p-6 border border-slate-700">
                    <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{results.cover_letter}</p>
                  </div>
                </div>
              )}

              {/* Skill Gaps */}
              {activeTab === 'skill-gaps' && (
                <div className="space-y-4">
                  <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-2">Top 5 Skill Gaps to Address</h2>
                  {results.skill_gaps.map((gap, i) => (
                    <div
                      key={i}
                      className="bg-slate-800 border border-slate-700 rounded-2xl p-5 flex gap-4 hover:border-indigo-700 transition-colors"
                    >
                      <div className="shrink-0 w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-bold">
                        {i + 1}
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-semibold text-white">{gap.skill}</h3>
                        <p className="text-slate-400 text-sm leading-relaxed">{gap.suggestion}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
