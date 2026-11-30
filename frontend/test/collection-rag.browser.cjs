const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('token', 'rag-test'));
    let owner = true, mode = 'ok', calls = 0;
    await page.route('**/api/**', async route => {
      const url = new URL(route.request().url());
      const path = url.pathname.replace(/^.*\/api/, '');
      let json = {};
      if (path === '/auth/me') json = { id: 1, name: 'RAG user', role: 'USER' };
      else if (path === '/notifications') json = [];
      else if (path === '/collections/1') json = { id: 1, name: 'Giải thuật', description: '', visibility: 'PUBLIC', is_owner: owner,
        items: Array.from({ length: 9 }, (_, i) => ({ document: { id: i + 1, title: `Tài liệu ${i + 1}`, content_version: 1, file_type: 'pdf' } })) };
      else if (path === '/collections/1/ask') {
        calls++;
        if (mode === 'slow') await new Promise(resolve => setTimeout(resolve, 400));
        const body = route.request().postDataJSON();
        assert.ok(body.documentIds.length <= 8);
        assert.equal(body.message, 'Nhị phân hoạt động thế nào?');
        if (mode === 'error') return route.fulfill({ status: 403, json: { message: 'Bạn không còn quyền đọc tài liệu.' } });
        if (mode === 'empty') json = { status: 'no_evidence', message: 'Chưa tìm thấy đoạn phù hợp.', sources: [], skipped: [{ documentId: 2, title: 'Tài liệu 2', reason: 'PDF quét cần OCR.' }] };
        else json = { reply: 'Tìm kiếm nhị phân cần sắp xếp [1].', sources: [{ id: 1, documentId: 1, title: 'Tài liệu 1', page: 3, chunk: 1, excerpt: 'Mảng cần sắp xếp. <script>alert(1)</script>' }], skipped: [] };
      }
      return route.fulfill({ json });
    });
    const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4174';
    for (const width of [1440, 768, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${base}/collections/1`);
      const panel = page.getByRole('region', { name: 'Hỏi AI về bộ sưu tập' });
      await panel.waitFor();
      assert.equal(await panel.getByRole('checkbox', { checked: true }).count(), 8);
      assert.equal(await panel.getByRole('checkbox').nth(8).isDisabled(), true);
      await panel.getByRole('checkbox').nth(0).uncheck();
      await panel.getByRole('checkbox').nth(8).check();
      await panel.getByRole('textbox').fill('Nhị phân hoạt động thế nào?');
      await panel.getByRole('button', { name: 'Hỏi AI', exact: true }).click();
      await panel.getByText('Trang 3', { exact: true }).waitFor();
      assert.equal(await panel.getByRole('link', { name: '[1] Tài liệu 1', exact: true }).getAttribute('href'), '/documents/1');
      assert.equal(await panel.locator('script').count(), 0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if (width === 375) await panel.screenshot({ path: require('node:path').join(require('node:os').tmpdir(), 'docshare-rag-mobile.png') });
    }
    mode = 'error';
    const panel = page.getByRole('region', { name: 'Hỏi AI về bộ sưu tập' });
    await panel.getByRole('button', { name: 'Hỏi AI', exact: true }).click();
    await panel.getByRole('alert').waitFor();
    assert.equal(await panel.getByText('Nguồn trích dẫn', { exact: true }).count(), 0);
    assert.equal(await panel.getByRole('textbox').inputValue(), 'Nhị phân hoạt động thế nào?');
    mode = 'empty';
    await panel.getByRole('button', { name: 'Hỏi AI', exact: true }).click();
    await panel.getByText('Chưa tìm thấy đoạn phù hợp.', { exact: true }).waitFor();
    await panel.getByText('Tài liệu 2: PDF quét cần OCR.', { exact: true }).waitFor();
    mode = 'slow';
    await panel.getByRole('button', { name: 'Hỏi AI', exact: true }).click();
    await panel.getByRole('button', { name: 'Dừng chờ', exact: true }).click();
    await page.waitForTimeout(500);
    assert.equal(await panel.getByText('Nguồn trích dẫn', { exact: true }).count(), 0);
    assert.equal(await panel.getByRole('button', { name: 'Hỏi AI', exact: true }).isEnabled(), true);
    owner = false;
    await page.reload();
    await page.getByRole('heading', { name: 'Giải thuật', exact: true }).waitFor();
    assert.equal(await page.getByRole('region', { name: 'Hỏi AI về bộ sưu tập' }).count(), 0);
    assert.equal(calls, 6);
    assert.deepEqual(errors, []);
    console.log('PASS collection RAG browser: selection limit, citations/pages/safe excerpts, error retry/no-evidence, owner-only and 3 viewports.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
