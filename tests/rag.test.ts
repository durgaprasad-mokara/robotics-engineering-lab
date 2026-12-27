import { describe, expect, it } from 'vitest';
import { processDocument, retrieveChunks } from '../src/engine/rag';

const LM2596_SAMPLE = `
# LM2596 Buck Converter Datasheet Summary
The LM2596 is a step-down (buck) switching voltage regulator capable of driving a 3A load with excellent line and load regulation.
Input voltage range: 4.5V to 40V DC. Output voltage: 5V fixed or adjustable 1.2V to 37V.

# How LM2596 Converts 12V to 5V
The internal 150kHz oscillator drives a switching transistor, inductor (33uH), Schottky catch diode, and output capacitor.
Duty cycle D = Vout / Vin = 5 / 12 = 41.7%. Efficiency is typically 85%.

# Safety Precautions
Never exceed 40V input. Provide adequate heatsink and fuse protection on the input rail.
`;

describe('RAG Document Intelligence Engine', () => {
  it('extracts, chunks, analyzes, and generates 6 EN/TE/HI suggested questions for LM2596', () => {
    const doc = processDocument('d1', 'lm2596-datasheet.md', 'text/markdown', LM2596_SAMPLE.length, LM2596_SAMPLE);
    expect(doc.status).toBe('Ready');
    expect(doc.chunks.length).toBeGreaterThanOrEqual(2);
    expect(doc.analysis.specs.length).toBeGreaterThan(0);
    expect(doc.analysis.formulas.length).toBeGreaterThan(0);

    expect(doc.suggestedQuestions.en).toHaveLength(6);
    expect(doc.suggestedQuestions.te).toHaveLength(6);
    expect(doc.suggestedQuestions.hi).toHaveLength(6);
    expect(doc.suggestedQuestions.en[0]).toContain('lm2596-datasheet.md');
  });

  it('retrieves relevant LM2596 chunks with page/section metadata and rejects unrelated queries', () => {
    const doc = processDocument('d1', 'lm2596-datasheet.md', 'text/markdown', LM2596_SAMPLE.length, LM2596_SAMPLE);
    const hits = retrieveChunks('Explain how LM2596 converts 12V to 5V', [doc], doc.id);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]!.chunk.text).toContain('150kHz');

    const miss = retrieveChunks('quantum chromodynamics quarks', [doc], doc.id, 4, 0.3);
    expect(miss).toHaveLength(0);
  });

  it('handles empty or unsupported files with Failed status', () => {
    const bad = processDocument('d2', 'empty.txt', 'text/plain', 0, '   ');
    expect(bad.status).toBe('Failed');
    expect(bad.error).toBeDefined();

    const badExt = processDocument('d3', 'archive.exe', 'application/octet-stream', 100, 'binary');
    expect(badExt.status).toBe('Failed');
  });
});
