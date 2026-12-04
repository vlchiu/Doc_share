const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('token', 'group-fixture'));
    const users = [{ id: 1, name: 'Chủ nhóm', role: 'USER' }, { id: 2, name: 'Thành viên mới', role: 'USER' }];
    const doc = { id: 10, title: 'Tài liệu riêng tư để học nhóm', visibility: 'PRIVATE', status: 'APPROVED', user_id: 1, user: users[0], file_type: 'pdf' };
    let group = null, viewer = 1, invited = false, shared = false, collection = null, posts = [], fail = '';
    const membership = () => group?.members.find(m => m.user_id === viewer);
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname.replace(/^.*\/api/, ''), method = route.request().method(), body = route.request().postDataJSON();
      if (path === fail) return route.fulfill({ status: 503, json: {} });
      let data = {};
      if (path === '/auth/me') data = users[viewer - 1];
      else if (path === '/notifications') data = { notifications: [], unreadCount: 0 };
      else if (path === '/documents/mine') data = viewer === 1 ? [doc] : [];
      else if (path === '/documents/saved') data = [doc];
      else if (path === '/documents/10') data = { ...doc, content_version: doc.content_version || 1, comments: [], created_at: '2026-11-26', avgScore: 0, totalRatings: 0 };
      else if (path === '/documents/10/visibility') { doc.visibility = body.visibility; doc.content_version = (doc.content_version || 1) + 1; data = { document: doc }; }
      else if (path === '/categories') data = [{ id: 1, name: 'Học tập' }];
      else if (path === '/groups') {
        if (method === 'POST') { group = { id: 1, ...body, owner_id: viewer, members: [{ user_id: viewer, user: users[viewer - 1], role: 'OWNER' }] }; data = group; }
        else data = membership() ? [{ ...group, members: [membership()], _count: { members: group.members.length } }] : [];
      } else if (path === '/groups/invitations') data = invited && viewer === 2 ? [{ id: 1, group: { id: 1, name: group.name, description: group.description }, inviter: users[0], expires_at: '2026-12-03' }] : [];
      else if (path === '/groups/invitations/1/respond') { invited = false; if (body.action === 'accept') group.members.push({ user_id: viewer, user: users[viewer - 1], role: 'MEMBER' }); data = { group_id: 1, message: 'Đã tham gia nhóm.' }; }
      else if (path.startsWith('/groups/1')) {
        if (!membership()) return route.fulfill({ status: 404, json: {} });
        if (path === '/groups/1') {
          if (method === 'PUT') Object.assign(group, body);
          if (method === 'DELETE') group = null;
          data = group ? { ...group, role: membership().role, viewer_id: viewer, invitations: invited ? [{ id: 1, user: users[1] }] : [] } : {};
        } else if (path === '/groups/1/invitations') { invited = true; data = { message: 'Đã gửi lời mời.' }; }
        else if (path === '/groups/1/invitations/1') invited = false;
        else if (path.startsWith('/groups/1/members/')) {
          const uid = Number(path.split('/').at(-1));
          if (method === 'PATCH') group.members.find(m => m.user_id === uid).role = body.role;
          else group.members = group.members.filter(m => m.user_id !== uid);
        } else if (path === '/groups/1/transfer') { group.owner_id = body.user_id; group.members.forEach(m => { m.role = m.user_id === body.user_id ? 'OWNER' : 'MEMBER'; }); }
        else if (path === '/groups/1/documents') { if (method === 'POST') shared = true; data = shared ? [{ document_id: 10, shared_by: 1, document: doc }] : []; }
        else if (path === '/groups/1/documents/10') { shared = false; if (collection) collection.items = []; }
        else if (path === '/groups/1/collections') {
          if (method === 'POST') collection = { id: 1, ...body, created_by: viewer, items: [] };
          data = collection ? [{ ...collection, can_manage: membership().role !== 'MEMBER' || collection.created_by === viewer }] : [];
        } else if (path === '/groups/1/collections/1') { if (method === 'PUT') Object.assign(collection, body); else collection = null; }
        else if (path === '/groups/1/collections/1/items') collection.items = [doc];
        else if (path === '/groups/1/collections/1/items/10') collection.items = [];
        else if (path === '/groups/1/posts') {
          if (method === 'POST' && !posts.some(p => p.request_id === body.request_id)) posts.unshift({ id: posts.length + 1, ...body, user_id: viewer, user: users[viewer - 1], created_at: new Date().toISOString() });
          data = { posts, page: 1, totalPages: 1 };
        } else if (path.startsWith('/groups/1/posts/')) posts = posts.filter(p => p.id !== Number(path.split('/').at(-1)));
      }
      await route.fulfill({ json: data });
    });
    const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4174';
    await page.goto(base + '/groups');
    await page.getByRole('button', { name: 'Tạo nhóm', exact: true }).click();
    await page.getByLabel('Tên', { exact: true }).fill('Nhóm ôn tập');
    await page.getByLabel('Mô tả', { exact: true }).fill('Cùng học tài liệu');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await page.getByRole('heading', { name: 'Nhóm ôn tập', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Thành viên', exact: true }).click();
    await page.getByLabel('Email tài khoản cần mời').fill('member@example.test');
    await page.getByRole('button', { name: 'Gửi lời mời', exact: true }).click();
    await page.getByRole('heading', { name: 'Lời mời đang chờ' }).waitFor();
    viewer = 2;
    await page.goto(base + '/groups?tab=invitations');
    await page.getByRole('button', { name: 'Chấp nhận', exact: true }).click();
    await page.getByRole('heading', { name: 'Nhóm ôn tập', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Xóa nhóm', exact: true }).count(), 0);
    await page.getByRole('button', { name: 'Thành viên', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: 'Gửi lời mời', exact: true }).count(), 0);
    viewer = 1; await page.reload();
    await page.getByLabel('Vai trò của Thành viên mới').selectOption('MANAGER');
    await page.locator('article p').filter({ hasText: /^Quản lý$/ }).waitFor();
    await page.getByRole('button', { name: 'Tài liệu', exact: true }).click();
    await page.getByRole('button', { name: 'Chia sẻ tài liệu', exact: true }).click();
    await page.getByRole('button', { name: 'Chia sẻ', exact: true }).click();
    await page.getByRole('button', { name: 'Đã chia sẻ', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Đóng hộp thoại' }).click();
    await page.getByRole('link', { name: doc.title, exact: true }).waitFor();
    await page.getByRole('button', { name: 'Bộ sưu tập', exact: true }).click();
    await page.getByRole('button', { name: 'Tạo bộ sưu tập nhóm', exact: true }).click();
    await page.getByLabel('Tên', { exact: true }).fill('Tài liệu tuần 1');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await page.getByLabel('Tài liệu cho Tài liệu tuần 1').selectOption('10');
    await page.getByRole('button', { name: 'Thêm vào bộ', exact: true }).click();
    await page.getByRole('link', { name: doc.title, exact: true }).waitFor();
    await page.reload();
    await page.getByRole('link', { name: doc.title, exact: true }).waitFor();
    await page.getByRole('button', { name: 'Thảo luận', exact: true }).click();
    await page.getByLabel('Nội dung thảo luận').fill('Mọi người cùng ôn tập nhé!');
    await page.getByRole('button', { name: 'Đăng thảo luận', exact: true }).click();
    await page.getByText('Mọi người cùng ôn tập nhé!', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Xóa thảo luận', exact: true }).click();
    await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await page.getByText('Chưa có thảo luận.', { exact: true }).waitFor();
    for (const tab of ['Tài liệu', 'Bộ sưu tập', 'Thành viên', 'Thảo luận']) {
      await page.getByRole('button', { name: tab, exact: true }).click();
      for (const width of [1440, 768, 375]) {
        await page.setViewportSize({ width, height: 900 });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tab} ${width}`);
      }
    }
    await page.getByRole('button', { name: 'Thành viên', exact: true }).click();
    await page.screenshot({ path: '/tmp/docshare-groups-mobile.png', fullPage: true });
    await page.getByRole('button', { name: 'Chuyển chủ nhóm', exact: true }).click();
    await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await page.getByRole('button', { name: 'Rời nhóm', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Rời nhóm', exact: true }).click();
    await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await page.waitForURL('**/groups');
    await page.goto(base + '/groups/1');
    await page.getByRole('alert').waitFor();
    viewer = 2; await page.reload();
    await page.getByRole('button', { name: 'Xóa nhóm', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Thành viên', exact: true }).click();
    fail = '/groups/1/documents';
    await page.getByRole('button', { name: 'Tài liệu', exact: true }).click();
    await page.getByRole('button', { name: 'Thử lại', exact: true }).waitFor();
    fail = ''; await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await page.getByRole('link', { name: doc.title, exact: true }).waitFor();
    await page.getByRole('button', { name: 'Xóa nhóm', exact: true }).click();
    await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await page.waitForURL('**/groups');
    assert.equal(group, null);
    viewer = 1;
    await page.goto(base + '/documents/10');
    await page.getByLabel('Quyền hiển thị tài liệu', { exact: true }).selectOption('PUBLIC');
    await page.getByRole('button', { name: 'Lưu quyền hiển thị', exact: true }).click();
    await page.getByRole('button', { name: 'Lưu quyền hiển thị', exact: true }).waitFor();
    await page.reload();
    await page.getByLabel('Quyền hiển thị tài liệu', { exact: true }).waitFor();
    assert.equal(await page.getByLabel('Quyền hiển thị tài liệu', { exact: true }).inputValue(), 'PUBLIC');
    await page.getByLabel('Quyền hiển thị tài liệu', { exact: true }).selectOption('PRIVATE');
    await page.getByRole('button', { name: 'Lưu quyền hiển thị', exact: true }).click();
    await page.getByText('Đã cập nhật quyền hiển thị.', { exact: true }).first().waitFor();
    assert.equal(doc.visibility, 'PRIVATE');
    await page.goto(base + '/upload');
    await page.getByLabel(/^Quyền hiển thị tài liệu/).selectOption('PRIVATE');
    assert.deepEqual(errors, []);
    console.log('PASS groups browser: create/invite/accept/roles, private sharing, collections/reload, discussion, owner transfer/leave/access error, retry/delete and 4 tabs x 3 viewports.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
