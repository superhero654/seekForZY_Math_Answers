# 📐 张宇1000题 · 解析速查

基于 **张宇1000题 数一【解析册】**（568页扫描PDF）的前端搜索工具。

输入章节编号或题号，快速定位到对应的解析内容。

## 功能

- 🔍 **智能搜索**：支持 `高数3` `线代2.5` `基础1.10` `强化概率4` `测试卷一` 等多种输入格式
- 📚 **章节导航**：左侧树形目录，按 基础篇/强化篇/综合篇 三层结构组织
- 🖼️ **页面图片渲染**：PDF 预转换为 JPEG 图片，浏览器直接加载，秒开无延迟
- 🎯 **题号定位**：支持章节内题号精确跳转（配合OCR数据更精准，也支持智能估算）
- ⌨️ **键盘翻页**：左右方向键快速前后翻页
- 📱 **响应式**：支持 PC / 平板 / 手机

## 快速开始

### 安装依赖

```bash
cd F:\seekForMath
npm install
```

### 开发模式

```bash
npm run dev
```

浏览器打开 `http://localhost:3000`

### 生产构建

```bash
npm run build
npm run preview
```

## 搜索语法

| 输入示例 | 含义 |
|----------|------|
| `高数3` | 高等数学 第3章 |
| `高数3.5` | 高等数学 第3章 第5题 |
| `3` | 第3章（匹配所有科目的第3章） |
| `线代2` | 线性代数 第2章 |
| `概率4.10` | 概率统计 第4章 第10题 |
| `基础1` | 基础篇 范围内的章节 |
| `强化 高数 1` | 强化篇 高等数学 第1章 |
| `测试卷一` | 综合篇 测试卷一 |

## 项目结构

```
seekForMath/
├── public/
│   ├── math_solutions.pdf      # PDF源文件
│   └── data/index.json         # 章节-页码索引
├── scripts/
│   └── build_questions.py      # OCR脚本（填充题号数据）
├── src/
│   ├── App.jsx                 # 主应用
│   ├── components/
│   │   ├── SearchBar.jsx       # 搜索栏（含自动补全）
│   │   ├── ChapterNav.jsx      # 章节目录树
│   │   ├── PDFViewer.jsx       # PDF页面渲染
│   │   ├── QuestionList.jsx    # 题目速查列表
│   │   └── Breadcrumb.jsx      # 面包屑 + 页码导航
│   ├── hooks/usePDF.js         # PDF.js封装
│   └── utils/parser.js         # 搜索输入解析器
└── index.html
```

## OCR 题号数据（可选）

要获得更精确的题号→页码映射，可运行 OCR 脚本：

```bash
cd F:\seekForMath
python scripts/build_questions.py --dpi 100
```

选项：
- `--chapters basic-math-1 basic-math-2` — 只处理指定章节
- `--start 8 --end 50` — 只处理指定页码范围
- `--dpi 100` — 降低分辨率以提高速度（默认150）

**注意**：EasyOCR 在 CPU 上速度较慢，处理全部568页大约需要 1-2 小时。可分批运行，脚本支持增量保存。

## 技术栈

- **前端框架**：React 19 + Vite 8
- **样式**：Tailwind CSS 4
- **PDF渲染**：PDF.js 6
- **OCR**：EasyOCR（Python，用于数据预处理）
