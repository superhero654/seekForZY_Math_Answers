import { useState, useEffect, useCallback, useMemo } from 'react'
import SearchBar from './components/SearchBar'
import ChapterNav from './components/ChapterNav'
import PDFViewer from './components/PDFViewer'
import QuestionList from './components/QuestionList'
import Breadcrumb from './components/Breadcrumb'
import { parseSearchInput, findInIndex } from './utils/parser'

const TOTAL_PAGES = 568
const INDEX_URL = './data/index.json'

export default function App() {
  // Data
  const [indexData, setIndexData] = useState(null)
  const [indexLoading, setIndexLoading] = useState(true)

  // Chapter/page state
  const [currentChapter, setCurrentChapter] = useState(null)
  const [currentPage, setCurrentPage] = useState(null)
  const [searchResults, setSearchResults] = useState([])

  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [showWelcome, setShowWelcome] = useState(true)

  // PDF is pre-rendered to images, no PDF.js needed

  // Load index data
  useEffect(() => {
    fetch(INDEX_URL)
      .then((res) => res.json())
      .then((data) => {
        setIndexData(data)
        setIndexLoading(false)
      })
      .catch((err) => {
        console.error('Index load error:', err)
        setIndexLoading(false)
      })
  }, [])

  // Generate search suggestions from index
  const suggestions = useMemo(() => {
    if (!indexData) return []
    const items = []
    for (const section of indexData.sections || []) {
      if (section.id === 'comprehensive') {
        for (const exam of (section.exams || [])) {
          items.push({
            label: exam.name,
            query: exam.name,
            sub: section.name,
            keywords: [exam.name, section.name],
          })
        }
        continue
      }
      for (const subject of (section.subjects || [])) {
        for (const chapter of (subject.chapters || [])) {
          items.push({
            label: `${subject.name} 第${chapter.number}章`,
            query: `${subject.name}${chapter.number}`,
            sub: `${section.name} · p.${chapter.startPage}`,
            keywords: [subject.name, `第${chapter.number}章`, `${chapter.number}`, section.name],
          })
          items.push({
            label: `${chapter.number}.`,
            query: `${subject.name}${chapter.number}`,
            sub: chapter.name,
            keywords: [`${chapter.number}`, chapter.name, subject.name],
          })
        }
      }
    }
    return items
  }, [indexData])

  // Handle search
  const handleSearch = useCallback((query) => {
    if (!indexData) return

    const parsed = parseSearchInput(query)
    if (!parsed) return

    const results = findInIndex(parsed, indexData)

    if (results.length === 1) {
      // Single result — navigate directly
      const result = results[0]
      setCurrentChapter(result)
      // 如果有题号，优先用精确/估算页码；否则用章节起始页
      setCurrentPage(
        result.estimatedPage || result.startPage
      )
      setSearchResults([])
      setShowWelcome(false)
      setMobileSidebarOpen(false)
    } else if (results.length > 1) {
      // Multiple results — show options
      setSearchResults(results)
      setShowWelcome(false)
    } else {
      setSearchResults([])
    }
  }, [indexData])

  // Handle chapter click from nav
  const handleChapterClick = useCallback((chapter) => {
    setCurrentChapter(chapter)
    setCurrentPage(chapter.startPage)
    setSearchResults([])
    setShowWelcome(false)
    setMobileSidebarOpen(false)
  }, [])

  // Handle page navigation
  const handlePrevPage = useCallback(() => {
    setCurrentPage((prev) => (prev && prev > 1 ? prev - 1 : prev))
  }, [])

  const handleNextPage = useCallback(() => {
    setCurrentPage((prev) => (prev && TOTAL_PAGES && prev < TOTAL_PAGES ? prev + 1 : prev))
  }, [TOTAL_PAGES])

  const handleJumpToPage = useCallback((page) => {
    if (page >= 1 && TOTAL_PAGES && page <= TOTAL_PAGES) {
      setCurrentPage(page)
      setShowWelcome(false)
    }
  }, [TOTAL_PAGES])

  // keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'ArrowLeft') handlePrevPage()
      if (e.key === 'ArrowRight') handleNextPage()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handlePrevPage, handleNextPage])

  // Render search results list
  const renderSearchResults = () => {
    if (searchResults.length === 0) return null

    return (
      <div className="p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-3">
          找到 {searchResults.length} 个匹配结果：
        </h3>
        <div className="space-y-2">
          {searchResults.map((result, idx) => (
            <button
              key={idx}
              onClick={() => handleChapterClick(result)}
              className="w-full text-left p-3 bg-white border border-gray-200 rounded-lg
                         hover:border-blue-300 hover:bg-blue-50 transition-all duration-150"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded">
                  {result.section}
                </span>
                <span className="text-sm font-medium text-gray-800">
                  {result.type === 'exam' ? result.name : `${result.subject} · 第${result.number}章 ${result.name}`}
                </span>
              </div>
              <div className="text-xs text-gray-400 mt-1">
                起始页码：p.{result.startPage}
                {result.questions && ` · ${result.questions.length} 题`}
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // Get questions for current chapter
  const currentQuestions = useMemo(() => {
    return currentChapter?.questions || []
  }, [currentChapter])

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* ===== Header ===== */}
      <header className="bg-white border-b border-gray-200 px-4 py-2 flex items-center gap-3 shrink-0 z-30">
        {/* Mobile menu button */}
        <button
          className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d={mobileSidebarOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
          </svg>
        </button>

        {/* Logo */}
        <h1 className="text-lg font-bold text-gray-800 whitespace-nowrap hidden sm:block">
          📐 解析速查
        </h1>

        {/* Search */}
        <div className="flex-1 flex justify-center">
          <SearchBar
            onSearch={handleSearch}
            suggestions={suggestions}
            placeholder="输入章节或题号，如「高数3.5」「线代2」「测试卷一」"
          />
        </div>

        {/* Sidebar toggle for desktop */}
        <button
          className="hidden lg:block p-2 hover:bg-gray-100 rounded-lg text-xs text-gray-500"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          title={sidebarOpen ? '收起导航' : '展开导航'}
        >
          {sidebarOpen ? '◀ 收起' : '▶ 展开'}
        </button>
      </header>

      {/* ===== Body ===== */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar - desktop */}
        <aside
          className={`
            hidden lg:block bg-white border-r border-gray-200 overflow-hidden transition-all duration-300
            ${sidebarOpen ? 'w-72' : 'w-0 border-r-0'}
          `}
        >
          <ChapterNav
            indexData={indexData}
            activeChapterId={currentChapter?.id || null}
            onChapterClick={handleChapterClick}
            highlightQuestion={currentChapter?.highlightQuestion || null}
          />
        </aside>

        {/* Sidebar - mobile overlay */}
        {mobileSidebarOpen && (
          <>
            <div
              className="lg:hidden fixed inset-0 bg-black/30 z-40"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <aside className="lg:hidden fixed left-0 top-0 bottom-0 w-80 bg-white z-50 shadow-xl overflow-hidden">
              <ChapterNav
                indexData={indexData}
                activeChapterId={currentChapter?.id || null}
                onChapterClick={handleChapterClick}
                highlightQuestion={currentChapter?.highlightQuestion || null}
                onClose={() => setMobileSidebarOpen(false)}
              />
            </aside>
          </>
        )}

        {/* Main content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Breadcrumb + page nav */}
          <Breadcrumb
            chapter={currentChapter}
            currentPage={currentPage}
            numPages={TOTAL_PAGES}
            onPrevPage={handlePrevPage}
            onNextPage={handleNextPage}
            onJumpToPage={handleJumpToPage}
          />

          {/* Content area */}
          <div className="flex-1 overflow-y-auto">
            {/* Search results (multiple matches) */}
            {renderSearchResults()}

            {/* Welcome state */}
            {showWelcome && !currentChapter && searchResults.length === 0 && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center max-w-lg px-4">
                  <div className="text-6xl mb-6">📐</div>
                  <h2 className="text-xl font-bold text-gray-800 mb-3">
                    张宇1000题 · 解析速查
                  </h2>
                  <p className="text-gray-500 mb-6 leading-relaxed">
                    支持按<strong>章节编号</strong>或<strong>题号</strong>快速定位解析内容。
                    <br />
                    输入示例：<code className="bg-gray-100 px-1.5 py-0.5 rounded text-blue-600">高数3.5</code>
                    <code className="bg-gray-100 px-1.5 py-0.5 rounded text-blue-600 ml-1">线代2</code>
                    <code className="bg-gray-100 px-1.5 py-0.5 rounded text-blue-600 ml-1">概率4.10</code>
                    <code className="bg-gray-100 px-1.5 py-0.5 rounded text-blue-600 ml-1">测试卷一</code>
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {['高数1', '高数3.5', '线代2', '概率4', '强化高数1', '测试卷一'].map((hint) => (
                      <button
                        key={hint}
                        onClick={() => handleSearch(hint)}
                        className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm
                                   text-gray-600 hover:border-blue-300 hover:text-blue-600
                                   hover:bg-blue-50 transition-all shadow-sm"
                      >
                        {hint}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PDF viewer */}
            {currentChapter && (
              <div className="p-4">
                {/* Chapter title */}
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-gray-800">
                    {currentChapter.type === 'exam'
                      ? currentChapter.name
                      : `第${currentChapter.number}章 ${currentChapter.name}`
                    }
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    {currentChapter.section}
                    {currentChapter.subject && ` · ${currentChapter.subject}`}
                    {currentChapter.startPage && ` · 起始页 p.${currentChapter.startPage}`}
                  </p>
                </div>

                {/* Question jump buttons */}
                {currentQuestions.length > 0 && (
                  <div className="mb-4 bg-white rounded-xl border border-gray-200 p-3">
                    <h4 className="text-xs font-medium text-gray-500 mb-2">
                      📝 题目速查（点击跳转）
                    </h4>
                    <QuestionList
                      questions={currentQuestions}
                      currentPage={currentPage}
                      onJumpToPage={handleJumpToPage}
                      highlightQuestion={currentChapter.highlightQuestion || null}
                    />
                  </div>
                )}

                {/* PDF page (pre-rendered image) */}
                <PDFViewer
                  pageNumber={currentPage}
                  numPages={TOTAL_PAGES}
                />

                {/* Quick page navigation */}
                <div className="flex items-center justify-center gap-4 mt-4">
                  <button
                    onClick={handlePrevPage}
                    disabled={!currentPage || currentPage <= 1}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                               text-sm text-gray-600 bg-transparent hover:bg-gray-100
                               transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    ← 上一页
                  </button>
                  <span className="text-sm text-gray-500">
                    {currentPage} / {TOTAL_PAGES}
                  </span>
                  <button
                    onClick={handleNextPage}
                    disabled={!currentPage || !TOTAL_PAGES || currentPage >= TOTAL_PAGES}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                               text-sm text-gray-600 bg-transparent hover:bg-gray-100
                               transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    下一页 →
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Keyboard shortcut hint */}
      {currentChapter && (
        <div className="hidden lg:block fixed bottom-4 right-4 text-xs text-gray-400 bg-white/90 px-2 py-1 rounded shadow-sm">
          ← → 键翻页
        </div>
      )}
    </div>
  )
}
