import type { Lang } from './lessons';

export type DocStatus = 'Uploaded' | 'Processing' | 'Extracting' | 'Generating embeddings' | 'Indexing' | 'Ready' | 'Failed';

export interface DocChunk {
  id: string;
  docId: string;
  docName: string;
  page: number;
  section: string;
  text: string;
  vector: number[];
}

export interface DocAnalysis {
  overview: string;
  mainSubject: string;
  summary: string;
  topics: string[];
  specs: string[];
  formulas: string[];
  safetyNotes: string[];
}

export interface UploadedDoc {
  id: string;
  name: string;
  fileType: string;
  sizeBytes: number;
  pages: number;
  status: DocStatus;
  uploadedAt: string;
  chunks: DocChunk[];
  analysis: DocAnalysis;
  suggestedQuestions: Record<Lang, string[]>;
  error?: string;
}

export interface RetrievedChunk {
  chunk: DocChunk;
  score: number;
}

const VEC_DIM = 128;

/** Deterministic local multilingual embedding (hashed char 3-grams + word tokens, L2-normalized). */
export function embedTextLocal(text: string): number[] {
  const vec = new Array<number>(VEC_DIM).fill(0);
  const norm = text.toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (!norm) return vec;

  const hashAdd = (tok: string, weight: number) => {
    let h = 2166136261;
    for (let i = 0; i < tok.length; i++) {
      h ^= tok.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = (h >>> 0) % VEC_DIM;
    vec[idx] = (vec[idx] ?? 0) + weight;
  };

  for (const w of norm.split(/[^a-z0-9\u0900-\u097f\u0c00-\u0c7f]+/)) {
    if (w.length >= 2) hashAdd(`w:${w}`, 2.0);
  }
  for (let i = 0; i <= norm.length - 3; i++) {
    hashAdd(`g:${norm.slice(i, i + 3)}`, 0.5);
  }

  let mag = 0;
  for (const v of vec) mag += v * v;
  mag = Math.sqrt(mag) || 1;
  return vec.map((v) => v / mag);
}

export function cosineSim(a: number[], b: number[]): number {
  let dot = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) dot += (a[i] ?? 0) * (b[i] ?? 0);
  return dot;
}

/** Extract readable text from plain text, Markdown, CSV, or raw PDF/XML text streams. */
export function extractTextFromBuffer(fileName: string, rawText: string): { pages: Array<{ page: number; section: string; text: string }>; error?: string } {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? 'txt';
  const supported = ['pdf', 'docx', 'doc', 'txt', 'md', 'markdown', 'csv', 'xlsx', 'pptx', 'jpg', 'jpeg', 'png'];
  if (!supported.includes(ext)) {
    return { pages: [], error: `Unsupported file type ".${ext}".` };
  }

  if (ext === 'jpg' || ext === 'jpeg' || ext === 'png') {
    return {
      pages: [{ page: 1, section: 'Image / OCR Pending', text: `Uploaded image "${fileName}". Local OCR service is required to extract text from scanned images.` }],
    };
  }

  let cleaned = rawText;
  if (ext === 'pdf') {
    // Extract readable ASCII/UTF-8 text strings from PDF streams when no Python OCR daemon is running
    const matches = rawText.match(/\(([^()\\]{3,200})\)/g) ?? [];
    const extracted = matches.map((m) => m.slice(1, -1)).join(' ').replace(/\s+/g, ' ').trim();
    cleaned = extracted.length > 40 ? extracted : rawText.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();
  } else if (ext === 'docx' || ext === 'xlsx' || ext === 'pptx') {
    cleaned = rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  if (!cleaned.trim()) {
    return { pages: [], error: 'No readable text could be extracted from this file.' };
  }

  const lines = cleaned.split(/\r?\n/);
  const pages: Array<{ page: number; section: string; text: string }> = [];
  let curSection = 'Overview';
  let buf: string[] = [];
  let pageNum = 1;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^#{1,3}\s+/.test(trimmed) || (/^[A-Z0-9][A-Z0-9\s\-:]{3,50}$/.test(trimmed) && trimmed.length < 60)) {
      if (buf.join('\n').trim().length > 40) {
        pages.push({ page: pageNum, section: curSection, text: buf.join('\n').trim() });
        buf = [];
        if (pages.length % 3 === 0) pageNum++;
      }
      curSection = trimmed.replace(/^#+\s*/, '');
    }
    if (trimmed) buf.push(trimmed);
  }
  if (buf.join('\n').trim()) {
    pages.push({ page: pageNum, section: curSection, text: buf.join('\n').trim() });
  }

  return { pages: pages.length ? pages : [{ page: 1, section: 'Document', text: cleaned.slice(0, 20000) }] };
}

export function chunkPages(docId: string, docName: string, pages: Array<{ page: number; section: string; text: string }>, maxChars = 650): DocChunk[] {
  const chunks: DocChunk[] = [];
  let seq = 0;

  for (const p of pages) {
    const words = p.text.split(/\s+/);
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).length > maxChars && cur.trim()) {
        chunks.push({
          id: `${docId}-c${++seq}`,
          docId,
          docName,
          page: p.page,
          section: p.section,
          text: cur.trim(),
          vector: embedTextLocal(`${p.section} ${cur.trim()}`),
        });
        cur = w;
      } else {
        cur = cur ? `${cur} ${w}` : w;
      }
    }
    if (cur.trim()) {
      chunks.push({
        id: `${docId}-c${++seq}`,
        docId,
        docName,
        page: p.page,
        section: p.section,
        text: cur.trim(),
        vector: embedTextLocal(`${p.section} ${cur.trim()}`),
      });
    }
  }
  return chunks;
}

export function retrieveChunks(query: string, docs: UploadedDoc[], targetDocId?: string, topK = 4, minScore = 0.14): RetrievedChunk[] {
  const qVec = embedTextLocal(query);
  const qTerms = query.toLowerCase().split(/[^a-z0-9\u0900-\u097f\u0c00-\u0c7f]+/).filter((w) => w.length >= 2);
  const pool = targetDocId ? docs.filter((d) => d.id === targetDocId) : docs;

  const scored: RetrievedChunk[] = [];
  for (const d of pool) {
    for (const ch of d.chunks) {
      const sem = cosineSim(qVec, ch.vector);
      const low = ch.text.toLowerCase();
      const kwHits = qTerms.filter((t) => low.includes(t)).length;
      const kwScore = qTerms.length ? (kwHits / qTerms.length) * 0.45 : 0;
      const score = sem * 0.65 + kwScore;
      if (score >= minScore) scored.push({ chunk: ch, score });
    }
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}

export function analyzeDocumentContent(docName: string, chunks: DocChunk[]): DocAnalysis {
  const full = chunks.map((c) => c.text).join('\n');
  const sections = [...new Set(chunks.map((c) => c.section))].slice(0, 8);
  const specs = [...new Set(full.match(/\b\d+(?:\.\d+)?\s*(?:V|mV|A|mA|W|kW|Ω|kΩ|MΩ|Hz|kHz|MHz|µF|cm|mm|°C|bar|kPa)\b/g) ?? [])].slice(0, 10);
  const formulas = [...new Set(full.match(/[A-Za-z_]{1,10}\s*=\s*[^.\n;]{3,45}/g) ?? [])].slice(0, 6);
  const safetyNotes = chunks
    .filter((c) => /safety|warning|caution|danger|max|never|isolate|ground/i.test(c.text))
    .map((c) => c.text.slice(0, 160))
    .slice(0, 3);

  return {
    overview: `Document "${docName}" parsed into ${chunks.length} searchable RAG chunks across ${sections.length} section(s).`,
    mainSubject: sections[0] || docName.replace(/\.[^.]+$/, ''),
    summary: chunks[0]?.text.slice(0, 260) ?? 'No summary available.',
    topics: sections,
    specs,
    formulas,
    safetyNotes,
  };
}

/** Generate 5-6 document-specific suggested questions dynamically in EN, TE, and HI. */
export function generateSuggestedQuestions(docName: string, analysis: DocAnalysis): Record<Lang, string[]> {
  const subject = analysis.mainSubject || docName.replace(/\.[^.]+$/, '');
  const t1 = analysis.topics[1] ?? subject;
  const specHint = analysis.specs[0] ?? 'rated voltage & current';
  const hasFormula = analysis.formulas.length > 0;

  return {
    en: [
      `What is ${subject} according to "${docName}"?`,
      `Explain the working principle of ${t1}.`,
      `What key specifications (${specHint}) are listed in "${docName}"?`,
      hasFormula ? `Explain the formula "${analysis.formulas[0]}" in this document.` : `What are the main components or pinouts in "${docName}"?`,
      `What are the real-world applications mentioned in "${docName}"?`,
      `What safety precautions or limits should I follow for ${subject}?`,
    ],
    te: [
      `"${docName}" ప్రకారం ${subject} అంటే ఏమిటి?`,
      `${t1} పనిచేసే సూత్రాన్ని వివరించండి.`,
      `"${docName}" లో ఉన్న ముఖ్యమైన స్పెసిఫికేషన్లు (${specHint}) ఏమిటి?`,
      hasFormula ? `ఈ డాక్యుమెంట్‌లోని సూత్రం "${analysis.formulas[0]}" ను వివరించండి.` : `"${docName}" లోని ముఖ్య భాగాలు మరియు పిన్అవుట్ ఏమిటి?`,
      `"${docName}" లో పేర్కొన్న ప్రాక్టికల్ ఉపయోగాలు ఏమిటి?`,
      `${subject} కోసం తీసుకోవలసిన భద్రతా జాగ్రత్తలు ఏమిటి?`,
    ],
    hi: [
      `"${docName}" के अनुसार ${subject} क्या है?`,
      `${t1} के कार्य सिद्धांत को समझाइए।`,
      `"${docName}" में दिए गए मुख्य विनिर्देश (${specHint}) क्या हैं?`,
      hasFormula ? `इस दस्तावेज़ के सूत्र "${analysis.formulas[0]}" को समझाइए।` : `"${docName}" में मुख्य घटक और पिनआउट क्या हैं?`,
      `"${docName}" में बताए गए व्यावहारिक अनुप्रयोग क्या हैं?`,
      `${subject} के लिए किन सुरक्षा सावधानियों का पालन करना चाहिए?`,
    ],
  };
}

export function processDocument(id: string, name: string, fileType: string, sizeBytes: number, rawText: string): UploadedDoc {
  const { pages, error } = extractTextFromBuffer(name, rawText);
  if (error || !pages.length) {
    return {
      id,
      name,
      fileType,
      sizeBytes,
      pages: 0,
      status: 'Failed',
      uploadedAt: new Date().toISOString(),
      chunks: [],
      analysis: { overview: error || 'Extraction failed.', mainSubject: name, summary: '', topics: [], specs: [], formulas: [], safetyNotes: [] },
      suggestedQuestions: { en: [], te: [], hi: [] },
      error: error || 'Extraction failed.',
    };
  }
  const chunks = chunkPages(id, name, pages);
  const analysis = analyzeDocumentContent(name, chunks);
  const suggestedQuestions = generateSuggestedQuestions(name, analysis);
  return {
    id,
    name,
    fileType,
    sizeBytes,
    pages: pages[pages.length - 1]?.page ?? 1,
    status: 'Ready',
    uploadedAt: new Date().toISOString(),
    chunks,
    analysis,
    suggestedQuestions,
  };
}
