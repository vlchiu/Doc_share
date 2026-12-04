const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage(); const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('token', 'messages-test'));
    const peer = { id: 2, name: 'Bạn học', role: 'USER', available: true };
    const admin = { id: 3, name: 'Hỗ trợ', role: 'ADMIN', available: true };
    const firstId = '11111111-1111-4111-8111-111111111111';
    const adminId = '22222222-2222-4222-8222-222222222222';
    const chats = new Map([[firstId, { id: firstId, peer, rows: [{ id: 1, sender_id: 2, content: 'Chào bạn', created_at: new Date().toISOString() }], unread: 1 }], [adminId, { id: adminId, peer: admin, rows: [], unread: 0 }]]);
    let failSend = true, failRead = true, counter = 2, getOlder = false, seenRequest, retryRequest, opens = 0;
    await page.route('**/api/**', async route => {
      const request = route.request(), url = new URL(request.url());
      const path = url.pathname.replace(/^.*\/api/, '');
      const body = request.postDataJSON(); let json = {};
      if (path === '/auth/me') json = { id: 1, name: 'Me', role: 'USER' };
      else if (path === '/notifications') json = [];
      else if (path === '/messages/unread') json = { count: [...chats.values()].reduce((sum, c) => sum + c.unread, 0) };
      else if (path === '/messages/people') json = { users: url.searchParams.get('admin') === '1' ? [admin] : url.searchParams.get('q') ? [peer] : [] };
      else if (path === '/messages/threads') {
        if (request.method() === 'POST') { opens++; json = body.recipientId === 3 ? chats.get(adminId) : chats.get(firstId); }
        else json = { threads: [...chats.values()].map(c => ({ ...c, lastMessage: c.rows.at(-1), unreadCount: c.unread })), hasMore: false, viewerId: 1 };
      } else if (/\/messages\/threads\/[^/]+\/messages/.test(path)) {
        const chat = chats.get(path.split('/')[3]);
        if (request.method() === 'POST') {
          if (failSend) {
            failSend = false; seenRequest = body.requestId;
            // Simulate a committed message whose response is lost.
            chat.rows.push({ id: counter++, sender_id: 1, content: body.content, request_id: body.requestId, created_at: new Date().toISOString() });
            return route.abort('failed');
          }
          retryRequest = body.requestId;
          let row = chat.rows.find(row => row.request_id === body.requestId);
          if (!row) { row = { id: counter++, sender_id: 1, content: body.content, request_id: body.requestId, created_at: new Date().toISOString() }; chat.rows.push(row); }
          json = { message: row };
        } else if (url.searchParams.has('before')) {
          getOlder = true; json = { thread: chat, viewerId: 1, messages: [{ id: 0, sender_id: 2, content: 'Tin cũ', created_at: new Date().toISOString() }], hasMore: false };
        } else {
          const after = url.searchParams.get('after');
          json = { thread: chat, viewerId: 1, messages: after !== null ? chat.rows.filter(row => row.id > Number(after)) : chat.rows, hasMore: after === null && chat.id === firstId };
        }
      } else if (/\/messages\/threads\/[^/]+\/read/.test(path)) {
        if (failRead) return route.fulfill({ status: 503, json: { message: 'Chưa cập nhật trạng thái đọc.' } });
        const chat = chats.get(path.split('/')[3]); chat.unread = chat.rows.filter(row => row.sender_id !== 1 && row.id > body.throughId).length;
      }
      await route.fulfill({ json });
    });
    const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4174';
    await page.goto(`${base}/messages?user=2`);
    const panel = page.getByRole('region', { name: 'Nội dung hội thoại' });
    await panel.getByText('Chào bạn', { exact: true }).waitFor();
    assert.equal(opens, 1);
    await panel.getByRole('button', { name: 'Tải tin nhắn cũ' }).click();
    await panel.getByText('Tin cũ', { exact: true }).waitFor(); assert.equal(getOlder, true);
    await panel.getByRole('textbox', { name: 'Nội dung tin nhắn' }).fill('Nội dung <script>an toàn</script>');
    await panel.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).click();
    await panel.getByRole('button', { name: 'Gửi lại', exact: true }).waitFor();
    await panel.getByRole('button', { name: 'Gửi lại', exact: true }).click();
    await panel.getByText('Nội dung <script>an toàn</script>', { exact: true }).waitFor();
    assert.equal(seenRequest, retryRequest);
    assert.equal(chats.get(firstId).rows.filter(row => row.request_id === seenRequest).length, 1);
    assert.equal(await panel.locator('script').count(), 0);
    failRead = false;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.waitForFunction(() => !document.querySelector('[role="status"]'));
    await page.getByRole('button', { name: 'Liên hệ admin', exact: true }).click();
    await page.getByRole('button', { name: 'Hỗ trợ · Admin', exact: true }).first().click();
    await panel.getByRole('link', { name: 'Hỗ trợ', exact: true }).waitFor();
    await panel.getByRole('textbox').fill('Xin hỗ trợ');
    await panel.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).click();
    await panel.getByText('Xin hỗ trợ', { exact: true }).waitFor();
    await page.reload();
    await panel.getByText('Xin hỗ trợ', { exact: true }).waitFor();
    // Incoming reply appears without reload.
    chats.get(adminId).rows.push({ id: counter++, sender_id: 3, content: 'Admin đã nhận', created_at: new Date().toISOString() });
    chats.get(adminId).unread = 1;
    await panel.getByText('Admin đã nhận', { exact: true }).waitFor({ timeout: 10000 });
    for (const width of [1440, 768, 375]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if (width === 375) await page.screenshot({ path: require('node:path').join(require('node:os').tmpdir(), 'docshare-messages-mobile.png'), fullPage: true });
    }
    // Mobile shows either the selected thread or the inbox list.
    const peopleTab = page.getByRole('button', { name: 'Người dùng', exact: true });
    await peopleTab.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Danh sách hội thoại' }).click();
    await panel.waitFor({ state: 'hidden' });
    await peopleTab.click();
    await page.getByRole('textbox', { name: 'Tìm theo tên' }).fill('Bạn');
    await page.getByRole('button', { name: 'Bạn học', exact: true }).click();
    await panel.getByText('Chào bạn', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS direct messages browser: user/admin start, persisted replies, polling, retry idempotency, older messages, read errors, safe content, search and responsive.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
