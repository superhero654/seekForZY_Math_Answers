"""
重新构建章节索引 — 通过OCR识别每一页的章节标题来确定正确的页码映射

使用方式：
  python scripts/rebuild_index.py
  python scripts/rebuild_index.py --dpi 100  # 低分辨率加速
"""

import json, os, re, argparse
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent
INDEX_PATH = PROJECT_ROOT / 'public' / 'data' / 'index.json'
PDF_PATH = PROJECT_ROOT / 'public' / 'math_solutions.pdf'

# 科目关键词
SUBJECT_MARKERS = {
    '高等数学': ['高等数学', '高数'],
    '线性代数': ['线性代数'],
    '概率统计': ['概率论与数理统计', '概率统计', '概率论'],
}

# 篇章关键词
SECTION_MARKERS = {
    '基础篇': ['基础篇', '零基础'],
    '强化篇': ['强化篇', '强化'],
}

# 章节匹配
CHAPTER_PATTERN = re.compile(r'第\s*(\d{1,2})\s*章\s*(.+)')
# 测试卷匹配
EXAM_PATTERN = re.compile(r'测试卷\s*([一二三四1-4])')


def init_ocr(dpi=150):
    import easyocr
    return easyocr.Reader(['ch_sim', 'en'], gpu=False)


def ocr_page(reader, doc, page_idx, dpi=150, tmp_dir=None):
    """OCR页面顶部1/4区域（章节标题通常在页面顶部）"""
    import fitz

    if tmp_dir is None:
        tmp_dir = PROJECT_ROOT / 'scripts' / '.ocr_tmp'
    os.makedirs(tmp_dir, exist_ok=True)

    page = doc[page_idx]
    pix = page.get_pixmap(dpi=dpi)
    tmp_path = os.path.join(tmp_dir, f'idx_{page_idx + 1}.png')
    pix.save(tmp_path)
    del pix, page

    try:
        results = reader.readtext(tmp_path, detail=1)

        if results:
            # 只保留页面顶部1/4区域的文本
            max_y = max(r[0][2][1] for r in results)
            threshold = max_y * 0.25
            top_texts = [r[1].strip() for r in results if r[0][0][1] < threshold]
        else:
            top_texts = []

        return top_texts
    finally:
        try:
            os.unlink(tmp_path)
        except (OSError, PermissionError):
            pass


def analyze_page(texts):
    """
    分析页面文本，返回 {subject, section, chapter_number, chapter_name, is_exam, exam_name}
    如果页面不是章节首页，返回 None
    """
    full = '\n'.join(texts)

    # 检测科目
    detected_subject = None
    for subject, markers in SUBJECT_MARKERS.items():
        for marker in markers:
            if marker in full:
                detected_subject = subject
                break
        if detected_subject:
            break

    # 检测篇章
    detected_section = None
    for section, markers in SECTION_MARKERS.items():
        for marker in markers:
            if marker in full:
                detected_section = section
                break
        if detected_section:
            break

    # 检测章节
    chap_match = CHAPTER_PATTERN.search(full)
    chapter_number = int(chap_match.group(1)) if chap_match else None
    chapter_name = chap_match.group(2).strip() if chap_match else None

    # 检测测试卷
    exam_match = EXAM_PATTERN.search(full)
    exam_name = None
    if exam_match:
        num_map = {'一': '一', '二': '二', '三': '三', '四': '四', '1': '一', '2': '二', '3': '三', '4': '四'}
        exam_name = f"测试卷{num_map[exam_match.group(1)]}"

    # 如果有章节号，这是一个章节起始页
    if chapter_number:
        return {
            'subject': detected_subject,
            'section': detected_section,
            'chapter_number': chapter_number,
            'chapter_name': chapter_name or '',
            'is_exam': False,
        }

    # 如果有测试卷
    if exam_name:
        return {
            'subject': None,
            'section': '综合篇',
            'chapter_number': None,
            'chapter_name': exam_name,
            'is_exam': True,
        }

    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--dpi', type=int, default=150)
    args = parser.parse_args()

    print("=" * 50)
    print("重新构建章节索引")
    print(f"DPI: {args.dpi}")
    print("=" * 50)

    print("加载EasyOCR...")
    reader = init_ocr()

    import fitz
    doc = fitz.open(str(PDF_PATH))
    total = doc.page_count
    print(f"PDF: {total}页")

    tmp_dir = PROJECT_ROOT / 'scripts' / '.ocr_tmp'

    # 扫描每一页，记录章节起始页
    chapters = []  # [{pdf_page, subject, section, chapter_number, chapter_name, is_exam}]
    current_subject = None
    current_section = None

    for pdf_page in range(1, total + 1):
        fitz_page = pdf_page - 1

        try:
            texts = ocr_page(reader, doc, fitz_page, dpi=args.dpi, tmp_dir=tmp_dir)
            info = analyze_page(texts)

            if info:
                # 持续追踪当前科目和篇章
                if info['subject']:
                    current_subject = info['subject']
                else:
                    info['subject'] = current_subject

                if info['section']:
                    current_section = info['section']
                else:
                    info['section'] = current_section

                info['pdf_page'] = pdf_page
                chapters.append(info)

                label = f"第{info['chapter_number']}章 {info['chapter_name']}" if not info['is_exam'] else info['chapter_name']
                print(f"  p.{pdf_page:3d} | {info.get('section', '?'):4s} | {info.get('subject', '?'):6s} | {label}")

        except Exception as e:
            print(f"  p.{pdf_page:3d} ⚠ {e}")

        if pdf_page % 50 == 0:
            print(f"  ...进度: {pdf_page}/{total} ({pdf_page/total*100:.0f}%)")

    doc.close()

    # 构建index.json结构
    print(f"\n找到 {len(chapters)} 个章节起始页")
    print("构建index.json...")

    # 分组：基础篇和强化篇的章节
    basic_chapters = {'高等数学': [], '线性代数': [], '概率统计': []}
    adv_chapters = {'高等数学': [], '线性代数': [], '概率统计': []}
    exam_chapters = []

    for ch in chapters:
        if ch['is_exam']:
            exam_chapters.append(ch)
            continue

        subject = ch.get('subject', '高等数学')
        section = ch.get('section', '基础篇')

        if section == '强化篇':
            target = adv_chapters
        else:
            target = basic_chapters

        if subject not in target:
            target[subject] = []
        target[subject].append({
            'number': ch['chapter_number'],
            'name': ch['chapter_name'],
            'pdf_page': ch['pdf_page'],
        })

    # 构建JSON
    sections = []

    # 基础篇
    basic_subjects = []
    for subj_name, ch_list in [('高等数学', basic_chapters['高等数学']),
                                ('线性代数', basic_chapters['线性代数']),
                                ('概率统计', basic_chapters['概率统计'])]:
        if ch_list:
            # 按章节号排序
            ch_list.sort(key=lambda c: c['number'])
            ch_data = []
            for i, ch in enumerate(ch_list):
                end_page = ch_list[i + 1]['pdf_page'] - 1 if i + 1 < len(ch_list) else ch['pdf_page'] + 5
                ch_data.append({
                    'id': f"basic-{subj_name[:2]}-{ch['number']}",
                    'number': ch['number'],
                    'name': ch['name'],
                    'startPage': ch['pdf_page'],
                    'endPage': end_page,
                    'questions': [],
                })
            basic_subjects.append({
                'id': f"basic-{subj_name[:2]}",
                'name': subj_name,
                'chapters': ch_data,
            })

    sections.append({
        'id': 'basic',
        'name': '基础篇',
        'subjects': basic_subjects,
    })

    # 强化篇
    adv_subjects = []
    for subj_name, ch_list in [('高等数学', adv_chapters['高等数学']),
                                ('线性代数', adv_chapters['线性代数']),
                                ('概率统计', adv_chapters['概率统计'])]:
        if ch_list:
            ch_list.sort(key=lambda c: c['number'])
            ch_data = []
            for i, ch in enumerate(ch_list):
                end_page = ch_list[i + 1]['pdf_page'] - 1 if i + 1 < len(ch_list) else ch['pdf_page'] + 5
                ch_data.append({
                    'id': f"adv-{subj_name[:2]}-{ch['number']}",
                    'number': ch['number'],
                    'name': ch['name'],
                    'startPage': ch['pdf_page'],
                    'endPage': end_page,
                    'questions': [],
                })
            adv_subjects.append({
                'id': f"adv-{subj_name[:2]}",
                'name': subj_name,
                'chapters': ch_data,
            })

    sections.append({
        'id': 'advanced',
        'name': '强化篇',
        'subjects': adv_subjects,
    })

    # 综合篇
    exam_list = []
    for ch in exam_chapters:
        exam_list.append({
            'id': f"exam-{ch['chapter_name']}",
            'name': ch['chapter_name'],
            'startPage': ch['pdf_page'],
            'endPage': ch['pdf_page'] + 10,
        })

    sections.append({
        'id': 'comprehensive',
        'name': '综合篇',
        'exams': exam_list,
    })

    index_data = {'sections': sections}

    with open(INDEX_PATH, 'w', encoding='utf-8') as f:
        json.dump(index_data, f, ensure_ascii=False, indent=2)

    print(f"index.json 已更新")
    print(f"基础篇: {sum(len(s['chapters']) for s in basic_subjects)} 章")
    print(f"强化篇: {sum(len(s['chapters']) for s in adv_subjects)} 章")
    print(f"综合篇: {len(exam_list)} 套试卷")


if __name__ == '__main__':
    main()
