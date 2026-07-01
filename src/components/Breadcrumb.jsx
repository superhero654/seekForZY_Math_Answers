import { useState } from 'react'

export default function Breadcrumb({ chapter, currentPage, numPages, onPrevPage, onNextPage, onJumpToPage }) {
  const [jumpValue, setJumpValue] = useState('')

  if (!chapter) return null

  const displayName = chapter.type === 'exam'
    ? chapter.name
    : `${chapter.subject || ''} · 第${chapter.number}章 ${chapter.name || ''}`

  const handleJump = (e) => {
    e.preventDefault()
    const page = parseInt(jumpValue)
    if (page >= 1 && page <= numPages && onJumpToPage) {
      onJumpToPage(page)
      setJumpValue('')
    }
  }

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-200 flex-wrap gap-2">
      {/* Breadcrumb path */}
      <div className="flex items-center gap-2 text-sm min-w-0">
        <span className="text-gray-400 shrink-0">📖</span>
        <span className="text-gray-500">{chapter.section}</span>
        <svg className="w-3 h-3 text-gray-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span className="font-medium text-gray-700 truncate">{displayName}</span>
        {chapter.highlightQuestion && (
          <>
            <svg className="w-3 h-3 text-gray-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span className="text-orange-600 font-medium shrink-0">
              第{chapter.highlightQuestion}题
            </span>
          </>
        )}
      </div>

      {/* Page navigation */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={onPrevPage}
          disabled={!currentPage || currentPage <= 1}
          className="px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg
                     hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed
                     transition-colors flex items-center gap-1"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          上一页
        </button>

        <span className="text-xs text-gray-500 px-2 py-1.5 bg-gray-50 rounded-lg min-w-[80px] text-center">
          {currentPage || '-'} / {numPages || '-'}
        </span>

        <button
          onClick={onNextPage}
          disabled={!currentPage || !numPages || currentPage >= numPages}
          className="px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg
                     hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed
                     transition-colors flex items-center gap-1"
        >
          下一页
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* Quick page jump */}
        <form onSubmit={handleJump} className="flex items-center ml-2">
          <input
            type="number"
            min={1}
            max={numPages}
            value={jumpValue}
            onChange={(e) => setJumpValue(e.target.value)}
            placeholder="跳转"
            className="w-14 px-2 py-1.5 text-xs text-center border border-gray-300 rounded-lg
                       focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </form>
      </div>
    </div>
  )
}
