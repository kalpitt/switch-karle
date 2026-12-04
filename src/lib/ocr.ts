/**
 * Reads text from pictures of a resume — a scanned PDF or a photo — on the
 * device, with Tesseract (WebAssembly). Nothing is uploaded: the engine, its
 * worker and the English model are served from this site and loaded only when
 * someone picks a scan, never by opening the page. The model is not kept in
 * browser storage (cacheMethod 'none').
 */

export type OcrProgress = (page: number, pages: number) => void

/** More pages than a resume has; a long scan is cut here to keep phones quick. */
export const OCR_MAX_PAGES = 3

type Source = HTMLCanvasElement | Blob

export async function ocrImages(sources: Source[], onPage?: OcrProgress): Promise<string> {
  const [{ createWorker, OEM }, workerUrl, coreUrl] = await Promise.all([
    import('tesseract.js'),
    import('tesseract.js/dist/worker.min.js?url'),
    import('tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'),
  ])
  const abs = (u: string) => new URL(u, window.location.href).href
  // Tesseract fetches "<langPath>/eng.traineddata.gz" itself; ocrModel in
  // astro.config.mjs puts the file there.
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    workerPath: abs(workerUrl.default),
    corePath: abs(coreUrl.default),
    langPath: abs(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/ocr`),
    workerBlobURL: false,
    cacheMethod: 'none',
    gzip: true,
  })
  try {
    const out: string[] = []
    for (let i = 0; i < sources.length; i++) {
      onPage?.(i + 1, sources.length)
      const { data: page } = await worker.recognize(sources[i]!)
      out.push(page.text)
    }
    return out.join('\n\n')
  } finally {
    await worker.terminate()
  }
}
