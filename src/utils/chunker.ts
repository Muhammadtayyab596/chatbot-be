// Splits long text into overlapping chunks. Tries to break on whitespace
// so words aren't sliced in half. Overlap helps preserve context across chunks.
export function chunkText(text: string, chunkSize = 500, overlap = 50): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= chunkSize) return [clean];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(start + chunkSize, clean.length);
    if (end < clean.length) {
      const lastSpace = clean.lastIndexOf(' ', end);
      if (lastSpace > start + chunkSize * 0.5) end = lastSpace;
    }
    chunks.push(clean.slice(start, end).trim());
    if (end === clean.length) break;
    start = end - overlap;
  }
  return chunks;
}
