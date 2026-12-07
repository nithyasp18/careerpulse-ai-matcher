import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PdfExtractionMetadata } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfTextItem {
  str: string;
  hasEOL?: boolean;
  transform?: number[];
}

function isTextItem(item: unknown): item is PdfTextItem {
  return (
    typeof item === 'object' &&
    item !== null &&
    'str' in item &&
    typeof (item as { str: unknown }).str === 'string'
  );
}

export interface PdfExtractionResult {
  text: string;
  metadata: PdfExtractionMetadata;
}

const MAX_PDF_BYTES = 15 * 1024 * 1024;

export async function extractTextFromPdf(file: File): Promise<PdfExtractionResult> {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    throw new Error('Please upload a valid PDF (.pdf) resume file.');
  }

  if (file.size > MAX_PDF_BYTES) {
    throw new Error('PDF file exceeds the 15 MB limit. Please upload a smaller file or paste your resume text.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();

    let pageOutput = '';
    let lastY: number | null = null;

    for (const rawItem of textContent.items) {
      if (!isTextItem(rawItem)) continue;

      const currentY =
        Array.isArray(rawItem.transform) && typeof rawItem.transform[5] === 'number'
          ? Math.round(rawItem.transform[5])
          : null;

      if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 4) {
        pageOutput += '\n';
      } else if (pageOutput.length > 0 && !pageOutput.endsWith('\n') && !pageOutput.endsWith(' ')) {
        pageOutput += ' ';
      }

      pageOutput += rawItem.str;

      if (rawItem.hasEOL) {
        pageOutput += '\n';
      }

      if (currentY !== null) {
        lastY = currentY;
      }
    }

    const cleanedPage = pageOutput
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (cleanedPage) {
      pageTexts.push(cleanedPage);
    }
  }

  const combinedText = pageTexts.join('\n\n').trim();

  if (!combinedText) {
    throw new Error(
      'No selectable text was found in this PDF (it may be a scanned image). Please paste your resume text directly below.'
    );
  }

  return {
    text: combinedText,
    metadata: {
      fileName: file.name,
      pageCount: pdf.numPages,
      characterCount: combinedText.length,
    },
  };
}
