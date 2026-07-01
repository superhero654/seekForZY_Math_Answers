import { useState, useRef, useEffect } from 'react'

export default function SearchBar({ onSearch, suggestions = [], placeholder }) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [selectedIdx, setSelectedIdx] = useState(-1)
  const inputRef = useRef(null)
  const dropdownRef = useRef(null)

  // Filter suggestions based on query
  const filtered = query.trim()
    ? suggestions.filter((s) =>
        s.label.toLowerCase().includes(query.toLowerCase()) ||
        (s.keywords || []).some(k => k.includes(query.toLowerCase()))
      ).slice(0, 8)
    : []

  useEffect(() => {
    setSelectedIdx(-1)
  }, [query])

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target) &&
          inputRef.current && !inputRef.current.contains(e.target)) {
        setFocused(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (selectedIdx >= 0 && filtered[selectedIdx]) {
      onSearch(filtered[selectedIdx].query)
      setQuery(filtered[selectedIdx].label)
    } else if (query.trim()) {
      onSearch(query.trim())
    }
    setFocused(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIdx((prev) => Math.min(prev + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIdx((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Escape') {
      setFocused(false)
    }
  }

  return (
    <div className="relative w-full max-w-xl">
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder || '输入章节编号或题号，如 "高数3.5" ...'}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl
                       text-sm text-gray-900 placeholder-gray-400
                       focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                       shadow-sm transition-shadow duration-150"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); inputRef.current?.focus() }}
              className="absolute right-12 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 bg-blue-500 text-white
                       text-xs rounded-lg hover:bg-blue-600 transition-colors"
          >
            搜索
          </button>
        </div>
      </form>

      {/* Dropdown suggestions */}
      {focused && filtered.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg
                     max-h-64 overflow-y-auto"
        >
          {filtered.map((item, idx) => (
            <button
              key={idx}
              className={`w-full text-left px-4 py-2.5 text-sm transition-colors
                ${idx === selectedIdx ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50 text-gray-700'}`}
              onMouseDown={() => {
                onSearch(item.query)
                setQuery(item.label)
                setFocused(false)
              }}
            >
              <span className="font-medium">{item.label}</span>
              {item.sub && (
                <span className="ml-2 text-xs text-gray-400">{item.sub}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Quick hints */}
      {focused && !query && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg p-3">
          <p className="text-xs text-gray-400 mb-2">试试输入：</p>
          <div className="flex flex-wrap gap-1.5">
            {['高数3', '线代2.5', '概率4', '基础1.10', '强化高数3', '测试卷一'].map((hint) => (
              <button
                key={hint}
                onMouseDown={() => {
                  onSearch(hint)
                  setQuery(hint)
                  setFocused(false)
                }}
                className="px-2 py-1 text-xs bg-gray-100 hover:bg-blue-100 hover:text-blue-700
                           rounded-md transition-colors"
              >
                {hint}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
