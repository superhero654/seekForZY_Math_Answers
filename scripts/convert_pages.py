"""
将PDF所有页面转换为JPEG图片（用于前端显示）

使用方式：
  python scripts/convert_pages.py

原因：PDF使用JBIG2压缩，PDF.js浏览器端不支持JBIG2解码。
用PyMuPDF预渲染为JPEG图片，浏览器直接加载显示。
"""

import fitz
import os
import time
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent
PDF_PATH = PROJECT_ROOT / 'public' / 'math_solutions.pdf'
OUT_DIR = PROJECT_ROOT / 'public' / 'pages'

# 配置
DPI = 150        # 渲染分辨率
JPEG_QUALITY = 55  # JPEG质量 (0-100)


def main():
    print("=" * 50)
    print("PDF → JPEG 页面转换")
    print(f"DPI: {DPI}, JPEG质量: {JPEG_QUALITY}")
    print("=" * 50)

    if not PDF_PATH.exists():
        print(f"错误: PDF文件不存在: {PDF_PATH}")
        return

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    doc = fitz.open(str(PDF_PATH))
    total = doc.page_count
    print(f"PDF: {total} 页")

    t_start = time.time()
    total_bytes = 0

    for i in range(total):
        page = doc[i]
        pix = page.get_pixmap(dpi=DPI)
        path = OUT_DIR / f'page_{i+1:03d}.jpg'
        pix.save(str(path), jpg_quality=JPEG_QUALITY)
        sz = path.stat().st_size
        total_bytes += sz

        elapsed = time.time() - t_start
        pct = (i + 1) / total * 100
        eta = elapsed / (i + 1) * (total - i - 1)
        if (i + 1) % 50 == 0 or i < 3 or i == total - 1:
            print(f"  [{i+1:3d}/{total}] {pct:5.1f}% | "
                  f"ETA: {eta:.0f}s | 本页: {sz//1024}KB")

    elapsed = time.time() - t_start
    print(f"\n完成! {total}页 / {elapsed:.0f}秒")
    print(f"总大小: {total_bytes/1024/1024:.1f}MB "
          f"({total_bytes/total/1024:.0f}KB/页)")
    doc.close()


if __name__ == '__main__':
    main()
