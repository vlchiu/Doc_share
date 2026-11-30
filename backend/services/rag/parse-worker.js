const { parentPort, workerData } = require('node:worker_threads');
(async () => {
  const buffer = Buffer.from(workerData.buffer);
  let pages;
  if (workerData.kind === 'pdf') {
    const { PDFParse } = require('pdf-parse');
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const info = await parser.getInfo();
      if (info.total > 200) throw new Error('TOO_LARGE');
      const result = await parser.getText();
      pages = result.pages.map(page => ({ page: page.num, text: page.text }));
    } finally { await parser.destroy(); }
  } else if (workerData.kind === 'docx') {
    const result = await require('mammoth').extractRawText({ buffer });
    pages = [{ page: null, text: result.value }];
  } else {
    pages = [{ page: null, text: buffer.toString('utf8') }];
  }
  if (pages.reduce((sum, page) => sum + page.text.length, 0) > 200000) throw new Error('TOO_LARGE');
  parentPort.postMessage({ pages });
})().catch(error => parentPort.postMessage({ error: error.message === 'TOO_LARGE' ? 'TOO_LARGE' : 'UNREADABLE' }));
