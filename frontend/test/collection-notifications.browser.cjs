const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('token', 'notification-fixture'));
    const user = { id: 2, name: 'Người theo dõi', role: 'USER' };
    let notices = [], reads = 0, marks = 0, failGet = false, failMark = false, hold = false, release, releaseMarkFailure;
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname.replace(/^.*\/api/, '');
      let data = {};
      if (path === '/auth/me') data = user;
      else if (path === '/collections') data = [];
      else if (path === '/notifications') {
        reads++;
        if (failGet) return route.fulfill({ status: 503, json: {} });
        data = { notifications: structuredClone(notices), unreadCount: notices.filter(n => !n.is_read).length };
        if (hold) { hold = false; await new Promise(resolve => { release = resolve; }); }
      } else if (path === '/notifications/read-all') {
        marks++;
        if (failMark) {
          await new Promise(resolve => { releaseMarkFailure = resolve; });
          return route.fulfill({ status: 503, json: {} });
        }
        notices = notices.map(n => ({ ...n, is_read: true }));
      } else if (path === '/collections/9') data = { id: 9, name: 'Ôn thi', description: '', visibility: 'PUBLIC', is_owner: false, is_following: true, items: [{ document: { id: 10, title: 'SQL cơ bản', file_type: 'pdf', user: { name: 'Tác giả' } } }] };
      await route.fulfill({ json: data }).catch(() => {});
    });
    const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4174';
    await page.goto(base + '/collections');
    const bell = page.getByRole('button', { name: 'Thông báo', exact: true });
    await bell.click();
    await page.getByText('Chưa có thông báo mới', { exact: true }).waitFor();
    await page.keyboard.press('Escape');
    notices = [{ id: 1, content: 'Bộ sưu tập “Ôn thi” vừa thêm tài liệu “SQL cơ bản”.', link: '/collections/9?document=10', is_read: false, created_at: '2026-11-26T03:00:00Z' }];
    const before = reads;
    await bell.click();
    await page.getByRole('button', { name: /Bộ sưu tập “Ôn thi”/ }).waitFor();
    assert.ok(reads > before, 'Opening the bell refreshes new notifications immediately');
    assert.equal(marks, 0, 'Opening does not silently mark unseen notifications read');
    await bell.locator('span').getByText('1', { exact: true }).waitFor();
    for (const width of [1440, 768, 375]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      const box = await page.locator('#notification-list').boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= width + 1, 'Notification panel stays inside viewport');
    }
    await page.screenshot({ path: '/tmp/docshare-collection-notifications-mobile.png', fullPage: true });
    await page.getByRole('button', { name: /Bộ sưu tập “Ôn thi”/ }).click();
    await page.waitForURL('**/collections/9?document=10');
    await page.getByRole('heading', { name: 'Ôn thi', exact: true }).waitFor();
    await bell.click();
    await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).waitFor();
    failMark = true;
    const refreshedAfterFailure = page.waitForResponse(response => response.url().endsWith('/api/notifications') && response.request().method() === 'GET').then(() => null, error => error);
    await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).click();
    // Some Chromium versions emit focusout with no destination when a focused button is disabled.
    const updating = page.getByRole('button', { name: 'Đang cập nhật…', exact: true });
    await updating.waitFor();
    await updating.evaluate(button => button.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null })));
    assert.equal(await bell.getAttribute('aria-expanded'), 'true', 'Temporary focus loss during a request must not close notifications');
    for (let i = 0; !releaseMarkFailure && i < 500; i++) await new Promise(resolve => setTimeout(resolve, 10));
    assert.ok(releaseMarkFailure, 'Mark-read failure request started');
    releaseMarkFailure();
    await page.getByText('Không đánh dấu đã đọc được. Vui lòng thử lại.', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).waitFor();
    const refreshError = await refreshedAfterFailure;
    if (refreshError) throw refreshError;
    failMark = false;
    hold = true;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    for (let i = 0; !release && i < 500; i++) await new Promise(resolve => setTimeout(resolve, 10));
    assert.ok(release, 'Background GET started');
    await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).click();
    await page.getByText('Đã đọc hết', { exact: true }).waitFor();
    release();
    await page.waitForTimeout(100);
    assert.equal(await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).count(), 0, 'Stale GET cannot restore unread state');
    await page.keyboard.press('Escape');
    await page.reload();
    await bell.click();
    await page.getByText('Đã đọc hết', { exact: true }).waitFor();
    await page.keyboard.press('Escape');
    failGet = true;
    await bell.click();
    await page.getByRole('button', { name: 'Thử lại', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: /Bộ sưu tập “Ôn thi”/ }).count(), 0);
    notices = [{ ...notices[0], content: 'Một bộ sưu tập bạn theo dõi đã có cập nhật. Nội dung hiện không còn khả dụng.', link: null }];
    failGet = false;
    await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
    const unavailable = page.getByRole('button', { name: /Nội dung hiện không còn khả dụng/ });
    await unavailable.waitFor();
    assert.equal(await unavailable.isDisabled(), true);
    await bell.focus();
    await page.keyboard.press('Tab');
    const allNotices = page.getByRole('link', { name: 'Xem tất cả thông báo' });
    assert.ok(await allNotices.evaluate(link => document.activeElement === link), 'The full notifications link is available by keyboard');
    assert.equal(await bell.getAttribute('aria-expanded'), 'true', 'Moving focus inside the panel keeps it open');
    await page.keyboard.press('Tab');
    assert.equal(await bell.getAttribute('aria-expanded'), 'false', 'Tab to another header control closes the panel');
    await bell.click();
    await unavailable.waitFor();
    await page.getByRole('heading', { name: 'Ôn thi', exact: true }).click();
    assert.equal(await bell.getAttribute('aria-expanded'), 'false', 'Outside click still closes the panel');
    assert.deepEqual(errors, []);
    console.log('PASS collection notifications browser: refresh on open, badge, navigation, read-all failure/persistence, stale GET cancellation, retry, unavailable item and 3 viewports.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
