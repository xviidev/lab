/**
 * Ultra-lightweight, zero-dependency PDF 1.4 generator for multi-page image lookbooks.
 * Embeds hardware-compressed JPEG streams directly into standard PDF XObjects.
 */

export interface PdfImagePage {
  width: number;
  height: number;
  jpegBytes: Uint8Array;
}

export function buildPdfFromJpegPages(
  pages: readonly PdfImagePage[],
): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteOffset = 0;

  function writeAscii(str: string) {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    byteOffset += bytes.length;
  }

  function writeBytes(bytes: Uint8Array) {
    chunks.push(bytes);
    byteOffset += bytes.length;
  }

  const offsets: number[] = [];

  // PDF Header
  writeAscii("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");

  const totalPages = pages.length;
  // Object 1: Catalog
  // Object 2: Pages root
  // For each page:
  //   obj (3 + i*3): Page
  //   obj (3 + i*3 + 1): Image XObject
  //   obj (3 + i*3 + 2): Content stream
  const totalObjects = 2 + totalPages * 3;

  // 1 0 obj: Catalog
  offsets[1] = byteOffset;
  writeAscii("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2 0 obj: Pages
  offsets[2] = byteOffset;
  const pageRefs = Array.from(
    { length: totalPages },
    (_, i) => `${3 + i * 3} 0 R`,
  ).join(" ");
  writeAscii(
    `2 0 obj\n<< /Type /Pages /Kids [ ${pageRefs} ] /Count ${totalPages} >>\nendobj\n`,
  );

  pages.forEach((page, index) => {
    const pageObjId = 3 + index * 3;
    const imageObjId = pageObjId + 1;
    const contentObjId = pageObjId + 2;

    // Content stream instructions: scale and draw the image
    const contentStream = `q\n${page.width} 0 0 ${page.height} 0 0 cm\n/Im1 Do\nQ\n`;
    const contentBytes = encoder.encode(contentStream);

    // Page object
    offsets[pageObjId] = byteOffset;
    writeAscii(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 ${page.width} ${page.height} ] /Resources << /XObject << /Im1 ${imageObjId} 0 R >> /ProcSet [ /PDF /ImageC ] >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    );

    // Image XObject (JPEG stream with DCTDecode)
    offsets[imageObjId] = byteOffset;
    writeAscii(
      `${imageObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`,
    );
    writeBytes(page.jpegBytes);
    writeAscii("\nendstream\nendobj\n");

    // Content stream object
    offsets[contentObjId] = byteOffset;
    writeAscii(
      `${contentObjId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`,
    );
    writeBytes(contentBytes);
    writeAscii("endstream\nendobj\n");
  });

  // Cross-reference table (xref)
  const xrefOffset = byteOffset;
  writeAscii(`xref\n0 ${totalObjects + 1}\n`);
  writeAscii("0000000000 65535 f \n");
  for (let i = 1; i <= totalObjects; i++) {
    const offset = offsets[i] ?? 0;
    writeAscii(`${String(offset).padStart(10, "0")} 00000 n \n`);
  }

  // Trailer
  writeAscii(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  // Merge all chunks into single Uint8Array
  const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
  const result = new Uint8Array(totalLength);
  let cur = 0;
  for (const chunk of chunks) {
    result.set(chunk, cur);
    cur += chunk.length;
  }

  return result;
}
