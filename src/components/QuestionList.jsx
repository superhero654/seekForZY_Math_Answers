export default function QuestionList({ questions, currentPage, onJumpToPage, highlightQuestion }) {
  if (!questions || questions.length === 0) {
    return (
      <div className="text-xs text-gray-400 text-center py-2">
        暂无题号数据，请浏览页面查找
      </div>
    )
  }

  return (
    <div className="flex flex-wrap gap-1.5 p-2">
      {questions.map((q) => {
        const isCurrent = q.page === currentPage
        const isHighlighted = highlightQuestion && q.number === highlightQuestion
        return (
          <button
            key={`${q.number}-${q.page}`}
            onClick={() => onJumpToPage(q.page)}
            className={`
              min-w-[2.5rem] px-2 py-1 text-xs rounded-md font-medium transition-all duration-150
              ${isHighlighted
                ? 'bg-orange-500 text-white ring-2 ring-orange-300 shadow-sm'
                : isCurrent
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50'
              }
            `}
            title={`第${q.number}题 — 第${q.page}页`}
          >
            {q.number}
          </button>
        )
      })}
    </div>
  )
}
