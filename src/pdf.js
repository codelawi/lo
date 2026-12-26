import 'core-js/actual';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import workerUrl from './pdf-worker.js?worker&url';
GlobalWorkerOptions.workerSrc = workerUrl;
export { getDocument };
