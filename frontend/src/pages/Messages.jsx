import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import useInboxPoll from '../hooks/useInboxPoll';

const changed = () => window.dispatchEvent(new Event('docshare-message-read'));
const merge = (old, rows) => [...new Map([...old, ...rows].map(row => [row.id, row])).values()].sort((a, b) => a.id - b.id);
function Thread({ id }) {
  const [rows, setRows] = useState([]);
  const [thread, setThread] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [more, setMore] = useState(false);
  const [olderBusy, setOlderBusy] = useState(false);
  const [error, setError] = useState('');
  const [readError, setReadError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [revision, setRevision] = useState(0);
  const pending = useRef(null);
  const lifetime = useRef(null);
  const bottom = useRef(null);
  const scroller = useRef(null);
  const nearBottom = useRef(true);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    let timer, running = false, newest, readThrough = 0;
    async function poll() {
      if (running || controller.signal.aborted) return;
      clearTimeout(timer);
      running = true;
      try {
        const { data } = await axiosClient.get(`/messages/threads/${id}/messages`, { signal: controller.signal,
          params: newest === undefined ? {} : { after: newest } });
        if (controller.signal.aborted) return;
        setThread(data.thread); setViewer(data.viewerId); setError('');
        if (newest === undefined) { setRows(data.messages); setMore(data.hasMore); }
        else setRows(old => merge(old, data.messages));
        newest = Math.max(newest || 0, ...data.messages.map(row => row.id));
        if (document.visibilityState === 'visible' && document.hasFocus() && nearBottom.current && newest > readThrough) {
          try {
            await axiosClient.put(`/messages/threads/${id}/read`, { throughId: newest }, { signal: controller.signal });
            if (!controller.signal.aborted) { readThrough = newest; setReadError(''); changed(); }
          } catch (e) {
            if (!controller.signal.aborted) setReadError(e.response?.data?.message || 'Chưa cập nhật được trạng thái đọc; sẽ thử lại.');
          }
        }
      } catch (e) {
        if (!controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được hội thoại.');
      } finally {
        running = false;
        if (!controller.signal.aborted) timer = setTimeout(poll, 3000);
      }
    }
    poll();
    const focus = () => { if (document.visibilityState === 'visible') poll(); };
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', focus);
    return () => { controller.abort(); clearTimeout(timer); window.removeEventListener('focus', focus); document.removeEventListener('visibilitychange', focus); };
  }, [id, revision]);
  useEffect(() => { if (nearBottom.current) bottom.current?.scrollIntoView({ block: 'nearest' }); }, [rows]);
  async function older() {
    if (!rows.length || olderBusy) return;
    setOlderBusy(true);
    const signal = lifetime.current.signal;
    try {
      const { data } = await axiosClient.get(`/messages/threads/${id}/messages`, { params: { before: rows[0].id }, signal });
      if (!signal.aborted) { nearBottom.current = false; setRows(old => merge(old, data.messages)); setMore(data.hasMore); }
    } catch (e) { if (!signal.aborted) setError(e.response?.data?.message || 'Không tải được tin cũ.'); }
    finally { setOlderBusy(false); }
  }
  async function send(event) {
    event.preventDefault();
    if (!text.trim() || sending || !thread?.peer.available) return;
    const content = text.trim();
    if (!pending.current || pending.current.content !== content) pending.current = { content, requestId: crypto.randomUUID() };
    setSending(true); setSendError('');
    const signal = lifetime.current.signal;
    try {
      const { data } = await axiosClient.post(`/messages/threads/${id}/messages`, pending.current, { signal });
      if (signal.aborted) return;
      nearBottom.current = true; setRows(old => merge(old, [data.message])); setText(''); pending.current = null; changed();
    } catch (e) { if (!signal.aborted) setSendError(e.response?.data?.message || 'Chưa xác nhận gửi thành công. Bấm Gửi lại để thử cùng tin nhắn.'); }
    finally { if (!signal.aborted) setSending(false); }
  }
  return <section className='min-w-0 rounded-2xl border border-blue-100 bg-white p-4' aria-label='Nội dung hội thoại'>
    {thread ? <div className='mb-3 border-b pb-3'><Link className='break-words font-semibold text-blue-700' to={`/users/${thread.peer.id}`}>{thread.peer.name}</Link>{thread.peer.role === 'ADMIN' && <span className='ml-2 rounded bg-blue-50 px-2 text-xs text-blue-700'>Admin</span>}<p className='mt-1 text-xs text-slate-500'>Tin nhắn riêng · tự cập nhật mỗi 3 giây</p></div> : <p>Đang mở hội thoại…</p>}
    {error && <div role='alert' className='my-3 text-sm text-rose-700'>{error} <button className='underline' disabled={sending} onClick={() => setRevision(value => value + 1)}>Thử tải lại</button></div>}
    <div ref={scroller} className='h-96 space-y-3 overflow-y-auto rounded-lg bg-slate-50 p-3' onScroll={() => { const node = scroller.current; nearBottom.current = node.scrollHeight - node.scrollTop - node.clientHeight < 100; }}>
      {more && <button className='ds-button-outline' onClick={older} disabled={olderBusy}>{olderBusy ? 'Đang tải…' : 'Tải tin nhắn cũ'}</button>}
      {thread && !rows.length && <p className='text-sm text-slate-500'>Chưa có tin nhắn. Hãy gửi lời chào.</p>}
      {rows.map(row => <article key={row.id} className={`max-w-[90%] rounded-xl p-3 ${row.sender_id === viewer ? 'ml-auto bg-blue-100' : 'mr-auto border bg-white'}`}>
        <p className='whitespace-pre-wrap break-words text-sm'>{row.content}</p><time className='mt-1 block text-xs text-slate-500' dateTime={row.created_at}>{new Date(row.created_at).toLocaleString('vi-VN')}</time>
      </article>)}<div ref={bottom} />
    </div>
    {readError && <p role='status' className='my-2 text-xs text-amber-700'>{readError}</p>}
    {thread && !thread.peer.available && <p className='my-3 text-sm text-amber-700'>Tài khoản này hiện không thể nhận tin nhắn.</p>}
    <form onSubmit={send} className='mt-4 space-y-2'><label className='block text-sm'>Nội dung tin nhắn<textarea className='ds-input mt-1 w-full' rows={3} maxLength={4000} value={text} disabled={sending || !thread?.peer.available} onChange={event => setText(event.target.value)} placeholder='Nhập tin nhắn…' /></label>
      {sendError && <p role='alert' className='text-sm text-rose-700'>{sendError}</p>}
      <button className='ds-button-primary' disabled={sending || !text.trim() || !thread?.peer.available}>{sending ? 'Đang gửi…' : sendError ? 'Gửi lại' : 'Gửi tin nhắn'}</button>
    </form>
  </section>;
}
function Inbox() {
  const [params, setParams] = useSearchParams();
  const id = params.get('thread');
  const target = params.get('user');
  const [page, setPage] = useState(1);
  const { data, error, retry } = useInboxPoll(`/messages/threads?page=${page}`, 10000);
  const [mode, setMode] = useState(params.get('admin') === '1' ? 'admin' : 'people');
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const [opening, setOpening] = useState(false);
  const [openError, setOpenError] = useState('');
  const [openRevision, setOpenRevision] = useState(0);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    const controller = new AbortController();
    setPeople([]); setSearchError(''); setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const { data: result } = await axiosClient.get('/messages/people', { params: { q: query, ...(mode === 'admin' ? { admin: '1' } : {}) }, signal: controller.signal });
        if (!controller.signal.aborted) setPeople(result.users || []);
      } catch (e) { if (!controller.signal.aborted) setSearchError(e.response?.data?.message || 'Chưa tìm được người nhận.'); }
      finally { if (!controller.signal.aborted) setSearching(false); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, mode]);
  useEffect(() => {
    if (!target) return;
    const controller = new AbortController();
    setOpening(true); setOpenError('');
    axiosClient.post('/messages/threads', { recipientId: Number(target) }, { signal: controller.signal }).then(({ data: result }) => {
      if (!controller.signal.aborted) { setOpening(false); setParams({ thread: result.id }, { replace: true }); }
    }).catch(e => { if (!controller.signal.aborted) setOpenError(e.response?.data?.message || 'Không mở được hội thoại.'); })
      .finally(() => { if (!controller.signal.aborted) setOpening(false); });
    return () => controller.abort();
  }, [target, setParams, openRevision]);
  async function open(person) {
    if (opening) return;
    setOpening(true); setOpenError('');
    try {
      const { data: result } = await axiosClient.post('/messages/threads', { recipientId: person.id });
      if (alive.current) { setParams({ thread: result.id }); retry(); }
    } catch (e) { if (alive.current) setOpenError(e.response?.data?.message || 'Không mở được hội thoại.'); }
    finally { if (alive.current) setOpening(false); }
  }
  return <div className='space-y-5'>
    <div><h1 className='text-2xl font-bold'>Tin nhắn</h1><p className='mt-2 text-sm text-slate-500'>Nhắn riêng với người dùng hoặc chọn admin để liên hệ hỗ trợ.</p></div>
    {openError && <p role='alert' className='text-rose-700'>{openError}{target && <button className='ml-2 underline' onClick={() => setOpenRevision(value => value + 1)}>Thử mở lại</button>}</p>}
    <div className={`ds-inbox grid items-start gap-5 xl:grid-cols-[300px_minmax(0,1fr)] ${id ? 'ds-inbox-selected' : ''}`}>
      <aside className='min-w-0 space-y-4 rounded-2xl border border-blue-100 bg-white p-4'>
        <h2 className='font-semibold'>Bắt đầu trò chuyện</h2>
        <div className='flex flex-wrap gap-2'><button className={mode === 'people' ? 'ds-button-primary' : 'ds-button-outline'} aria-pressed={mode === 'people'} onClick={() => setMode('people')}>Người dùng</button><button className={mode === 'admin' ? 'ds-button-primary' : 'ds-button-outline'} aria-pressed={mode === 'admin'} onClick={() => setMode('admin')}>Liên hệ admin</button></div>
        <label className='block text-sm'>Tìm theo tên<input className='ds-input mt-1 w-full' maxLength={100} value={query} onChange={e => setQuery(e.target.value)} placeholder='Nhập ít nhất 2 ký tự…' /></label>
        {searchError && <p role='alert' className='text-sm text-rose-700'>{searchError}</p>}
        {searching ? <p className='text-sm'>Đang tìm…</p> : <div className='max-h-48 space-y-2 overflow-y-auto'>{people.map(person => <button key={person.id} className='block w-full break-words rounded-lg border p-2 text-left text-sm hover:bg-blue-50' disabled={opening} onClick={() => open(person)}>{person.name}{person.role === 'ADMIN' ? ' · Admin' : ''}</button>)}{!people.length && <p className='text-sm text-slate-500'>{mode === 'admin' ? 'Chưa có admin phù hợp đang nhận tin nhắn.' : query.trim().length < 2 ? 'Nhập tên để tìm người bạn muốn nhắn tin.' : 'Không tìm thấy người dùng phù hợp.'}</p>}</div>}
        <h2 className='border-t pt-4 font-semibold'>Hội thoại của bạn</h2>
        {error && <p role='alert' className='text-sm text-rose-700'>{error} <button className='underline' onClick={retry}>Thử lại</button></p>}
        {!data && !error && <p>Đang tải hội thoại…</p>}
        <div className='max-h-80 space-y-2 overflow-y-auto'>{(data?.threads || []).map(thread => <button key={thread.id} onClick={() => setParams({ thread: thread.id })} aria-pressed={id === thread.id} className={`block w-full rounded-lg border p-3 text-left ${id === thread.id ? 'border-blue-400 bg-blue-50' : ''}`}>
          <span className='block break-words font-medium'>{thread.peer.name}{thread.peer.role === 'ADMIN' ? ' · Admin' : ''}</span>
          <span className='block truncate text-xs text-slate-500'>{thread.lastMessage?.content || 'Chưa có tin nhắn'}</span>
          {thread.unreadCount > 0 && <span className='text-xs font-semibold text-blue-700'>{thread.unreadCount} chưa đọc</span>}
        </button>)}</div>
        {data && !data.threads?.length && <p className='text-sm text-slate-500'>Chưa có hội thoại.</p>}
        <div className='flex items-center justify-between gap-2 text-sm'><button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Trước</button><span>Trang {page}</span><button disabled={!data?.hasMore} onClick={() => setPage(p => p + 1)}>Sau →</button></div>
      </aside>
      {id ? <div className='min-w-0'><button className='ds-inbox-back ds-button-outline mb-3' onClick={() => setParams({})}>← Danh sách hội thoại</button><Thread key={id} id={id} /></div> : <div className='rounded-2xl border border-dashed p-8 text-center text-slate-500'>{opening ? 'Đang mở hội thoại…' : 'Chọn một người dùng, admin hoặc hội thoại để bắt đầu.'}</div>}
    </div>
  </div>;
}
export default function Messages() { return <Inbox />; }
