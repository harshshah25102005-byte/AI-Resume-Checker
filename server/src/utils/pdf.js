const pdfParse = require('pdf-parse/lib/pdf-parse.js'); // direct path avoids pdf-parse's debug-mode bug
const { httpError } = require('./http');

const clean = (t) =>
  t.replace(/\r/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

exports.extractText = async (buffer) => {
  if (!buffer || buffer.slice(0, 5).toString() !== '%PDF-') throw httpError(415, 'That file is not a valid PDF');
  let data;
  try { data = await pdfParse(buffer); }
  catch { throw httpError(422, 'We could not read this PDF. It may be corrupted or password-protected.'); }
  const text = clean(data.text || '');
  const words = text.split(/\s+/).filter(Boolean).length;
  // Scanned / image-only PDFs have almost no extractable text layer
  if (words < 40) throw httpError(422, 'This looks like a scanned or image-only PDF with no selectable text. Export a text-based PDF from your editor and upload it again.');
  if (words > 6000) throw httpError(422, 'This PDF is too long to be a resume. Upload only the resume pages.');
  return { text, pages: data.numpages };
};
