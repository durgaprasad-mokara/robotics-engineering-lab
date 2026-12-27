import { inArtifact, use } from './claude';
/** Returns false when the host cannot save files, so the caller can offer Copy instead. */
export async function download(filename: string, data: string): Promise<boolean> {
  if (inArtifact()) { const d = await use('downloads'); if (!d) return false; try { await d.save({ filename, data }); return true; } catch { return false; } }
  const u = URL.createObjectURL(new Blob([data], { type: 'text/plain' })), a = document.createElement('a');
  a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
  return true;
}
