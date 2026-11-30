const { Worker } = require('node:worker_threads');
const fs = require('node:fs/promises');
const path = require('node:path');
const axios = require('axios');
const { sourceForDocument } = require('../../utils/documentStorage');
const MAX_BYTES = 10 * 1024 * 1024;
function kindOf(doc) {
  const type = (doc.file_type || '').toLowerCase();
  const name = (doc.file_url || '').split('?')[0].toLowerCase();
  if (type === 'pdf' || type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (type === 'docx' || type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || name.endsWith('.docx')) return 'docx';
  if (type === 'txt' || type === 'text/plain' || name.endsWith('.txt')) return 'txt';
  throw new Error('UNSUPPORTED');
}
function parse(buffer, kind, signal) {
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const worker = new Worker(path.join(__dirname, 'parse-worker.js'), {
      workerData: { buffer, kind }, resourceLimits: { maxOldGenerationSizeMb: 128 },
    });
    let done = false;
    const finish = (error, pages) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      void worker.terminate();
      if (error) reject(error); else resolve(pages);
    };
    const abort = () => finish(new Error('ABORTED'));
    const timer = setTimeout(() => finish(new Error('PARSE_TIMEOUT')), 12000);
    signal?.addEventListener('abort', abort, { once: true });
    worker.once('message', result => finish(result.error ? new Error(result.error) : null, result.pages));
    worker.once('error', () => finish(new Error('UNREADABLE')));
    worker.once('exit', () => { if (!done) finish(new Error('UNREADABLE')); });
    if (signal?.aborted) abort();
  });
}
async function extract(doc, signal) {
  const kind = kindOf(doc);
  if (doc.file_size > MAX_BYTES) throw new Error('TOO_LARGE');
  const source = sourceForDocument(doc);
  let buffer;
  if (source.path) {
    // Read at most MAX_BYTES+1 even if the local file grows after stat.
    const file = await fs.open(source.path, 'r');
    try {
      if ((await file.stat()).size > MAX_BYTES) throw new Error('TOO_LARGE');
      const target = Buffer.alloc(MAX_BYTES + 1);
      let offset = 0;
      while (offset < target.length) {
        signal?.throwIfAborted();
        const { bytesRead } = await file.read(target, offset, target.length - offset, null);
        if (!bytesRead) break;
        offset += bytesRead;
      }
      if (offset > MAX_BYTES) throw new Error('TOO_LARGE');
      buffer = target.subarray(0, offset);
    } finally { await file.close(); }
  } else {
    const result = await axios.get(source.url, { responseType: 'arraybuffer', signal,
      timeout: 10000, maxContentLength: MAX_BYTES, maxRedirects: 0 });
    buffer = Buffer.from(result.data);
  }
  signal?.throwIfAborted();
  const pages = await parse(buffer, kind, signal);
  if (!pages.some(page => page.text.trim())) throw new Error('NO_TEXT');
  return pages;
}
module.exports = { extract, kindOf, parse };
