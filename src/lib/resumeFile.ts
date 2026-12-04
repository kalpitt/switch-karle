/**
 * Reads a resume file in the browser and returns its text. Nothing is uploaded
 * here: the file never leaves the device. The page shows and cleans the text,
 * then builds a prompt the user copies (PRIVACY.md, "The callback fixer sends nothing").
 *
 * The readers are loaded only when someone picks a file, so the page stays
 * light for people who paste.
 */

import { nameHints } from '../engine/profileFix'
import { OCR_MAX_PAGES, ocrImages } from './ocr'

export type FileProblem = 'type' | 'size' | 'noText' | 'read'

export type FileRead = { text: string; hints: string[]; scanned: boolean } | { problem: FileProblem }

export const RESUME_FILE_MAX_BYTES = 5 * 1024 * 1024

export function fileKind(file: { name: string; type: string }): 'pdf' | 'docx' | 'txt' | 'image' | null {
  const name = file.name.toLowerCase()
  if (/\.(?:jpe?g|png|webp)$/.test(name) || /^image\/(?:jpeg|png|webp)$/.test(file.type)) return 'image'
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return 'pdf'
  if (name.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    return 'docx'
  if (name.endsWith('.txt') || file.type === 'text/plain') return 'txt'
  return null
}

interface PdfRead {
  text: string
  /** Draws the first pages as pictures, for when the PDF is a scan. */
  pictures: () => Promise<HTMLCanvasElement[]>
  done: () => Promise<void>
  /** The biggest text on page one, which is usually the person's name. */
  biggest: string
}

/** One piece of text pdf.js found, with where it sits. */
interface Run {
  str: string
  x: number
  y: number
  width: number
  size: number
}

/**
 * Lines in the order the PDF stores them, which keeps two-column resumes in
 * their columns. pdf.js's own end-of-line marks are not trusted: it marks some
 * mid-line ("worth\n₹12 crore") and misses others, gluing a name placed at the
 * right onto the address beside it. So lines and spaces are worked out from
 * where each run sits: a move down starts a line, a wide jump along the same
 * line starts one too, and a small gap is a space.
 */
export function joinRuns(runs: Run[]): string {
  const lines: string[] = []
  let line = ''
  let prev: Run | null = null
  let space = false
  for (const r of runs) {
    if (r.str.trim() === '') {
      space = space || r.str.length > 0
      continue
    }
    if (prev) {
      const size = Math.max(prev.size, r.size)
      const gap = r.x - (prev.x + prev.width)
      if (Math.abs(r.y - prev.y) > size * 0.5 || gap > size * 4 || gap < -size * 4) {
        lines.push(line)
        line = ''
      } else if ((space || gap > Math.min(prev.size, r.size) * 0.15) && !/\s$/.test(line) && !/^\s/.test(r.str)) {
        line += ' '
      }
    }
    line += r.str
    prev = r
    space = false
  }
  if (line) lines.push(line)
  return lines.join('\n')
}

async function pdfText(data: ArrayBuffer): Promise<PdfRead> {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const task = pdfjs.getDocument({ data })
  const doc = await task.promise
  const pages: string[] = []
  let biggest = ''
  for (let p = 1; p <= doc.numPages; p++) {
    const content = await (await doc.getPage(p)).getTextContent()
    const runs: Run[] = []
    for (const item of content.items) {
      if (!('str' in item)) continue
      const [a = 0, b = 0, , , x = 0, y = 0] = item.transform as number[]
      runs.push({ str: item.str, x, y, width: item.width, size: item.height || Math.hypot(a, b) })
    }
    if (p === 1) {
      const top = Math.max(0, ...runs.filter((r) => r.str.trim()).map((r) => r.size))
      biggest = runs
        .filter((r) => r.size >= top * 0.98 && r.str.trim())
        .map((r) => r.str)
        .join(' ')
        .slice(0, 60)
    }
    pages.push(joinRuns(runs))
  }
  const pictures = async () => {
    const out: HTMLCanvasElement[] = []
    for (let p = 1; p <= Math.min(doc.numPages, OCR_MAX_PAGES); p++) {
      const page = await doc.getPage(p)
      // About 200 dpi: enough for Tesseract on resume-sized type, small enough for a phone.
      const viewport = page.getViewport({ scale: 2.8 })
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      await page.render({ canvas, viewport }).promise
      out.push(canvas)
    }
    return out
  }
  return { text: pages.join('\n\n'), biggest, pictures, done: () => task.destroy() }
}

async function docxText(data: ArrayBuffer): Promise<string> {
  const mammoth = await import('mammoth')
  const result = await mammoth.extractRawText({ arrayBuffer: data })
  return result.value
}

/** Called while a scan is being read, page by page. */
export type ScanProgress = (page: number, pages: number) => void

const tidy = (raw: string) =>
  raw
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const hasText = (text: string) => text.replace(/\s/g, '').length >= 50

export async function readResumeFile(file: File, onScan?: ScanProgress): Promise<FileRead> {
  const kind = fileKind(file)
  if (kind === null) return { problem: 'type' }
  if (file.size > RESUME_FILE_MAX_BYTES) return { problem: 'size' }
  let text: string
  let biggest = ''
  let scanned = false
  try {
    if (kind === 'pdf') {
      const pdf = await pdfText(await file.arrayBuffer())
      try {
        text = tidy(pdf.text)
        biggest = pdf.biggest
        // A scanned PDF is pictures of pages: read the words off the pictures.
        if (!hasText(text)) {
          scanned = true
          onScan?.(0, 0)
          const pictures = await pdf.pictures()
          text = tidy(await ocrImages(pictures, onScan))
        }
      } finally {
        await pdf.done()
      }
    } else if (kind === 'image') {
      scanned = true
      onScan?.(0, 0)
      text = tidy(await ocrImages([file], onScan))
    } else {
      text = tidy(kind === 'docx' ? await docxText(await file.arrayBuffer()) : await file.text())
    }
  } catch {
    return { problem: 'read' }
  }
  if (!hasText(text)) return { problem: 'noText' }
  // The file name and the biggest text often hold the person's name, which
  // helps the cleaner find it when it is not the first line.
  return { text, hints: nameHints(file.name, biggest), scanned }
}
