import { useState } from 'react'

const OSS_BASE = 'https://java-super-project.oss-cn-beijing.aliyuncs.com/pages'

function pageImagePath(pageNumber) {
  return `${OSS_BASE}/page_${String(pageNumber).padStart(3, '0')}.jpg`
}

export default function PDFViewer({ pageNumber, numPages }) {
  const [imgLoaded, setImgLoaded] = useState(false)
  const [imgError, setImgError] = useState(false)

  if (!pageNumber) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <svg className="w-16 h-16 text-gray-200 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-sm text-gray-400">
            在左侧选择一个章节，或在上方搜索题目
          </p>
        </div>
      </div>
    )
  }

  const src = pageImagePath(pageNumber)

  return (
    <div>
      {/* Page image */}
      <div className="flex justify-center bg-gray-100 rounded-lg p-4 min-h-96">
        {!imgLoaded && !imgError && (
          <div className="flex items-center justify-center w-full min-h-96">
            <div className="text-center">
              <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-gray-500">加载页面图片...</p>
            </div>
          </div>
        )}

        {imgError && (
          <div className="flex items-center justify-center w-full min-h-96">
            <div className="text-center">
              <svg className="w-12 h-12 text-red-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <p className="text-sm text-red-500">图片加载失败</p>
              <p className="text-xs text-gray-400 mt-1">
                页面图片尚未生成。请运行：<br/>
                <code className="bg-gray-100 px-1 rounded">python scripts/convert_pages.py</code>
              </p>
            </div>
          </div>
        )}

        <img
          src={src}
          alt={`第 ${pageNumber} 页`}
          onLoad={() => { setImgLoaded(true); setImgError(false) }}
          onError={() => { setImgError(true); setImgLoaded(false) }}
          className="shadow-xl rounded-sm max-w-full"
          style={{ display: imgLoaded ? 'block' : 'none' }}
        />
      </div>

      {/* Page indicator */}
      <div className="text-center mt-2 text-xs text-gray-400">
        第 {pageNumber} / {numPages} 页
      </div>
    </div>
  )
}
