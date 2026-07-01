import { useState } from 'react'

function ChevronIcon({ open }) {
  return (
    <svg
      className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
      fill="none" stroke="currentColor" viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  )
}

function ChapterItem({ chapter, active, onClick, highlightQuestion }) {
  return (
    <button
      className={`chapter-link w-full text-left ${active ? 'active' : ''}`}
      onClick={() => onClick(chapter)}
    >
      <span className="flex-1 truncate">
        第{chapter.number}章 {chapter.name}
      </span>
      {highlightQuestion && (
        <span className="text-xs text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded">
          第{highlightQuestion}题
        </span>
      )}
      <span className="text-xs text-gray-400">p.{chapter.startPage}</span>
    </button>
  )
}

function SubjectGroup({ subject, activeChapterId, onChapterClick, highlightQuestion }) {
  const [open, setOpen] = useState(true)

  return (
    <div className="mb-1">
      <button
        className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-gray-700
                   hover:bg-gray-100 rounded-md transition-colors"
        onClick={() => setOpen(!open)}
      >
        <ChevronIcon open={open} />
        <span>{subject.name}</span>
        <span className="text-xs text-gray-400 ml-auto">{subject.chapters.length}章</span>
      </button>
      {open && (
        <div className="ml-2 border-l-2 border-gray-100 pl-2">
          {subject.chapters.map((ch) => (
            <ChapterItem
              key={ch.id}
              chapter={ch}
              active={activeChapterId === ch.id}
              onClick={onChapterClick}
              highlightQuestion={
                activeChapterId === ch.id ? highlightQuestion : null
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}

function SectionGroup({ section, activeChapterId, onChapterClick, highlightQuestion }) {
  const [open, setOpen] = useState(true)

  return (
    <div className="mb-3">
      <button
        className="flex items-center gap-2 w-full px-3 py-2 text-sm font-semibold text-gray-800
                   hover:bg-gray-100 rounded-md transition-colors sticky top-0 bg-gray-50 z-10"
        onClick={() => setOpen(!open)}
      >
        <ChevronIcon open={open} />
        <span>{section.name}</span>
      </button>
      {open && (
        <div className="ml-1">
          {section.subjects?.map((subject) => (
            <SubjectGroup
              key={subject.id}
              subject={subject}
              activeChapterId={activeChapterId}
              onChapterClick={onChapterClick}
              highlightQuestion={highlightQuestion}
            />
          ))}
          {section.exams?.map((exam) => (
            <button
              key={exam.id}
              className={`chapter-link w-full text-left ${activeChapterId === exam.id ? 'active' : ''}`}
              onClick={() => onChapterClick({ ...exam, type: 'exam' })}
            >
              <span className="flex-1">{exam.name}</span>
              <span className="text-xs text-gray-400">p.{exam.startPage}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ChapterNav({
  indexData,
  activeChapterId,
  onChapterClick,
  highlightQuestion,
  onClose,
}) {
  if (!indexData || !indexData.sections) {
    return (
      <div className="p-4 text-sm text-gray-400 text-center">
        加载索引数据中...
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-gray-700">📚 目录导航</h3>
        {onClose && (
          <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-md lg:hidden">
            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        {indexData.sections.map((section) => (
          <SectionGroup
            key={section.id}
            section={section}
            activeChapterId={activeChapterId}
            onChapterClick={onChapterClick}
            highlightQuestion={highlightQuestion}
          />
        ))}
      </div>

      {/* Footer info */}
      <div className="px-3 py-2 border-t border-gray-200 text-xs text-gray-400">
        共 {indexData.sections.reduce((sum, s) =>
          sum + (s.subjects || []).reduce((ss, sub) => ss + (sub.chapters || []).length, 0)
          + (s.exams || []).length, 0
        )} 个章节
      </div>
    </div>
  )
}
