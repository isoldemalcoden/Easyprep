/** Browser-/Android-Anbindung für das Screening (OCR offline, HTTP ohne CORS auf dem Gerät). */
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { FetchResult, ScreeningDeps } from './index';

async function ocr(file: Blob): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const base = new URL('tesseract/', document.baseURI).href;
  const worker = await createWorker('deu', 1, {
    workerPath: `${base}worker.min.js`,
    corePath: base.replace(/\/$/, ''),
    langPath: base.replace(/\/$/, ''),
    gzip: false,
    workerBlobURL: false,
  });
  try {
    return (await worker.recognize(file)).data.text;
  } finally {
    await worker.terminate();
  }
}

async function fetchPage(url: string): Promise<FetchResult> {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({ url, responseType: 'text', connectTimeout: 15000, readTimeout: 15000 });
    return { status: res.status, body: typeof res.data === 'string' ? res.data : JSON.stringify(res.data) };
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  return { status: res.status, body: await res.text() };
}

export const newId = () => crypto.randomUUID();
export const platformDeps: ScreeningDeps = { ocr, fetchPage, newId };
