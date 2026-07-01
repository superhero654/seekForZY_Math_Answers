/**
 * 解析用户搜索输入
 * 支持格式：
 *   "3"           → { chapter: 3 }
 *   "高数3"       → { subject: "高等数学", chapter: 3 }
 *   "基础3.5"     → { section: "基础篇", chapter: 3, question: 5 }
 *   "线代2"       → { subject: "线性代数", chapter: 2 }
 *   "概率4.10"    → { subject: "概率统计", chapter: 4, question: 10 }
 *   "强化 高数 1.3" → { section: "强化篇", subject: "高等数学", chapter: 1, question: 3 }
 *   "测试卷一"     → { section: "综合篇", exam: "测试卷一" }
 *   "1.5"         → { chapter: 1, question: 5 }
 */

const SUBJECT_ALIASES = {
  '高数': '高等数学',
  '高等数学': '高等数学',
  '数学': '高等数学',
  '高': '高等数学',
  '线代': '线性代数',
  '线性代数': '线性代数',
  '线性': '线性代数',
  '线': '线性代数',
  '概率': '概率统计',
  '概率论': '概率统计',
  '概率统计': '概率统计',
  '概': '概率统计',
  '统计': '概率统计',
}

const SECTION_ALIASES = {
  '基础': '基础篇',
  '基础篇': '基础篇',
  '强化': '强化篇',
  '强化篇': '强化篇',
  '综合': '综合篇',
  '综合篇': '综合篇',
  '测试': '综合篇',
  '测试卷': '综合篇',
}

export function parseSearchInput(input) {
  if (!input || !input.trim()) return null

  const raw = input.trim()

  // 尝试匹配测试卷
  const examMatch = raw.match(/测试卷[一二三四1-4]?/i)
  if (examMatch) {
    const examMap = { '一': '测试卷一', '二': '测试卷二', '三': '测试卷三', '四': '测试卷四', '1': '测试卷一', '2': '测试卷二', '3': '测试卷三', '4': '测试卷四' }
    const key = examMatch[0].replace('测试卷', '')
    return { section: '综合篇', exam: examMap[key] || `测试卷${key}` }
  }

  const result = {}

  // 检测部分（基础/强化/综合）
  for (const [alias, section] of Object.entries(SECTION_ALIASES)) {
    if (raw.includes(alias)) {
      result.section = section
      break
    }
  }

  // 检测科目
  for (const [alias, subject] of Object.entries(SUBJECT_ALIASES)) {
    if (raw.includes(alias)) {
      result.subject = subject
      break
    }
  }

  // 检测章节和题号：匹配 "数字.数字" 或 "数字-数字" 或单独数字
  const dotMatch = raw.match(/(\d+)\.(\d+)/)   // "3.5"
  const dashMatch = raw.match(/(\d+)-(\d+)/)    // "3-5"
  const numMatches = raw.match(/(\d+)/g)        // 所有数字

  if (dotMatch) {
    result.chapter = parseInt(dotMatch[1])
    result.question = parseInt(dotMatch[2])
  } else if (dashMatch) {
    result.chapter = parseInt(dashMatch[1])
    result.question = parseInt(dashMatch[2])
  } else if (numMatches) {
    // 第一个数字是章节号
    if (numMatches.length === 1) {
      result.chapter = parseInt(numMatches[0])
    } else if (numMatches.length === 2) {
      // 可能是"高数3 5"这种
      const lastTwo = numMatches.slice(-2).map(Number)
      // 检查是否合理的章节-题目组合
      if (lastTwo[0] <= 20 && lastTwo[1] <= 200) {
        result.chapter = lastTwo[0]
        result.question = lastTwo[1]
      } else {
        result.chapter = lastTwo[0]
      }
    } else {
      result.chapter = parseInt(numMatches[0])
    }
  }

  return Object.keys(result).length > 0 ? result : null
}

/**
 * 根据题号估算所在页码。
 * 有精确OCR数据时直接查找，否则用插值估算。
 */
function estimateQuestionPage(chapter, questionNumber) {
  if (!questionNumber || !chapter) return null

  const questions = chapter.questions || []
  const startPage = chapter.startPage || 1
  const endPage = chapter.endPage || startPage

  // 有精确题号数据时直接查找
  if (questions.length > 0) {
    const found = questions.find((q) => q.number === questionNumber)
    if (found) return found.page

    // 用最近题号插值
    const sorted = [...questions].sort((a, b) => a.number - b.number)
    for (let i = 0; i < sorted.length - 1; i++) {
      if (questionNumber > sorted[i].number && questionNumber < sorted[i + 1].number) {
        const ratio = (questionNumber - sorted[i].number) / (sorted[i + 1].number - sorted[i].number)
        return Math.round(sorted[i].page + ratio * (sorted[i + 1].page - sorted[i].page))
      }
    }
    if (questionNumber > sorted[sorted.length - 1].number) {
      return Math.min(endPage, sorted[sorted.length - 1].page + 1)
    }
    return Math.max(startPage, sorted[0].page - 1)
  }

  // 无数据时均匀分布估算（假设每页约3道题）
  const pageCount = endPage - startPage + 1
  const estimatedTotal = Math.max(pageCount * 3, 5)
  const estimatedPage = startPage + Math.floor((questionNumber - 1) / estimatedTotal * pageCount)
  return Math.min(endPage, Math.max(startPage, estimatedPage))
}

/**
 * 根据解析结果在索引中查找匹配的章节
 */
export function findInIndex(parsed, indexData) {
  if (!parsed || !indexData) return []

  const results = []
  const { sections = [] } = indexData

  for (const section of sections) {
    // 部分筛选
    if (parsed.section && section.name !== parsed.section) continue
    // 跳过综合篇的常规搜索（除非明确指定）
    if (!parsed.section && section.id === 'comprehensive' && !parsed.exam) continue

    if (section.id === 'comprehensive' && parsed.exam) {
      // 匹配测试卷
      for (const exam of (section.exams || [])) {
        if (exam.name === parsed.exam || exam.name.includes(parsed.exam)) {
          results.push({
            section: section.name,
            type: 'exam',
            ...exam,
          })
        }
      }
      continue
    }

    for (const subject of (section.subjects || [])) {
      // 科目筛选
      if (parsed.subject && subject.name !== parsed.subject) continue

      for (const chapter of (subject.chapters || [])) {
        // 章节筛选
        if (parsed.chapter && chapter.number !== parsed.chapter) continue

        results.push({
          section: section.name,
          subject: subject.name,
          type: 'chapter',
          ...chapter,
          highlightQuestion: parsed.question || null,
          estimatedPage: estimateQuestionPage(chapter, parsed.question),
        })
      }
    }
  }

  return results
}
