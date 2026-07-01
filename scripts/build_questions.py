"""
OCR脚本：扫描PDF页面，定位题号，更新index.json中的questions字段。

策略：
- 每页OCR全文，匹配题号模式（如 "1.(答案]", "5。(答案)", "12.【解析】"）
- 每个题号记录首次出现的页码
- 增量保存，支持中断续跑

使用方式：
  python scripts/build_questions.py
  python scripts/build_questions.py --chapters basic-math-1 basic-math-2 --dpi 120
"""

import json
import sys
import os
import re
import argparse
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent
INDEX_PATH = PROJECT_ROOT / 'public' / 'data' / 'index.json'
PDF_PATH = PROJECT_ROOT / 'public' / 'math_solutions.pdf'

# 题号匹配模式 — 匹配 "序号.答案" "序号。答案" "序号．答案" 等
QUESTION_PATTERNS = [
    # "1.(答案] (D)" → number 1
    re.compile(r'(?:^|\n)\s*(\d{1,3})\s*[\.．。、]\s*[\(（]?\s*答'),
    # "5。(答案) (C)" → number 5
    re.compile(r'(?:^|\n)\s*(\d{1,3})\s*[。．\.、]\s*[\(（]?\s*解'),
    # "12.【解析】" → number 12
    re.compile(r'(?:^|\n)\s*(\d{1,3})\s*[\.．。、\【]'),
    # 独立行开头的纯数字（题号）
    re.compile(r'^\s*(\d{1,3})\s*$', re.MULTILINE),
]


def init_ocr():
    """初始化EasyOCR"""
    import easyocr
    return easyocr.Reader(['ch_sim', 'en'], gpu=False)


def ocr_page(reader, doc, page_idx, dpi=150, tmp_dir=None):
    """OCR整页，返回全部文本"""
    import fitz
    page = doc[page_idx]
    pix = page.get_pixmap(dpi=dpi)

    if tmp_dir is None:
        tmp_dir = PROJECT_ROOT / 'scripts' / '.ocr_tmp'
    os.makedirs(tmp_dir, exist_ok=True)
    tmp_path = os.path.join(tmp_dir, f'page_{page_idx + 1}.png')
    pix.save(tmp_path)
    del pix
    del page

    try:
        results = reader.readtext(tmp_path, detail=0)
        return results  # list of strings
    finally:
        try:
            os.unlink(tmp_path)
        except (OSError, PermissionError):
            pass


def extract_question_numbers(text_lines):
    """从OCR文本行中提取题号"""
    full_text = '\n'.join(text_lines)
    numbers = set()

    for pattern in QUESTION_PATTERNS:
        for m in pattern.finditer(full_text):
            num = int(m.group(1))
            if 1 <= num <= 200:
                numbers.add(num)

    return sorted(numbers)


def build_questions_for_range(reader, doc, start_page, end_page, tmp_dir=None):
    """
    扫描指定页码范围，返回 {question_number: page_number} 映射。
    """
    question_map = {}

    for pdf_page in range(start_page, end_page + 1):
        fitz_page = pdf_page - 1
        if fitz_page >= doc.page_count:
            break

        try:
            texts = ocr_page(reader, doc, fitz_page, tmp_dir=tmp_dir)
            numbers = extract_question_numbers(texts)

            for num in numbers:
                if num not in question_map:
                    question_map[num] = pdf_page

            if numbers:
                print(f"  p.{pdf_page:3d} → 题号: {numbers}")

        except Exception as e:
            print(f"  p.{pdf_page:3d} ⚠ 失败: {e}")

    return question_map


def load_index():
    with open(INDEX_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)


def save_index(data):
    with open(INDEX_PATH, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def get_all_chapters(index_data):
    chapters = []
    for section in index_data.get('sections', []):
        for subject in section.get('subjects', []):
            for ch in subject.get('chapters', []):
                chapters.append({
                    'section_name': section['name'],
                    'subject_name': subject['name'],
                    'chapter': ch,
                })
        if 'exams' in section:
            for exam in section.get('exams', []):
                chapters.append({
                    'section_name': section['name'],
                    'subject_name': None,
                    'chapter': exam,
                })
    return chapters


def main():
    parser = argparse.ArgumentParser(description='OCR扫描PDF页面，定位题号')
    parser.add_argument('--start', type=int, help='起始PDF页码')
    parser.add_argument('--end', type=int, help='结束PDF页码')
    parser.add_argument('--chapters', nargs='*', help='指定章节ID列表')
    parser.add_argument('--dpi', type=int, default=150, help='OCR DPI (默认150，调低可加速)')
    args = parser.parse_args()

    print("=" * 50)
    print("张宇1000题 · 题号定位脚本")
    print("=" * 50)

    index_data = load_index()

    print("加载EasyOCR（首次运行需下载模型）...")
    reader = init_ocr()
    print("OCR引擎就绪")

    import fitz
    doc = fitz.open(str(PDF_PATH))
    print(f"PDF已加载，共{doc.page_count}页")

    if args.chapters:
        all_chapters = get_all_chapters(index_data)
        target_chapters = [c for c in all_chapters if c['chapter']['id'] in args.chapters]
    else:
        target_chapters = get_all_chapters(index_data)

    if args.start or args.end:
        start = args.start or 1
        end = args.end or 568
        target_chapters = [
            c for c in target_chapters
            if c['chapter'].get('startPage', 0) <= end and c['chapter'].get('endPage', 0) >= start
        ]

    tmp_dir = PROJECT_ROOT / 'scripts' / '.ocr_tmp'
    os.makedirs(tmp_dir, exist_ok=True)

    print(f"\n待处理: {len(target_chapters)} 个章节, DPI={args.dpi}")
    print("-" * 50)

    for idx, ch_info in enumerate(target_chapters):
        ch = ch_info['chapter']
        start = ch.get('startPage', 1)
        end = ch.get('endPage', start)

        existing = ch.get('questions', [])
        if existing and len(existing) > 2:
            print(f"\n[{idx+1}/{len(target_chapters)}] {ch_info.get('section_name', '')} - {ch.get('name', '')} (已有{len(existing)}题，跳过)")
            continue

        print(f"\n[{idx+1}/{len(target_chapters)}] {ch_info.get('section_name', '')} · {ch_info.get('subject_name', '')} · {ch.get('name', '')} (p.{start}-{end})")

        question_map = build_questions_for_range(reader, doc, start, end, tmp_dir=tmp_dir)

        ch['questions'] = [
            {'number': num, 'page': page}
            for num, page in sorted(question_map.items())
        ]

        save_index(index_data)
        print(f"  -> 共 {len(question_map)} 道题: {sorted(question_map.keys())[:30]}{'...' if len(question_map) > 30 else ''}")

    print("\n" + "=" * 50)
    total = sum(len(ch['chapter'].get('questions', [])) for ch in get_all_chapters(index_data))
    print(f"完成！总计索引 {total} 道题")
    doc.close()


if __name__ == '__main__':
    main()
