import { useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import axiosClient from '../api/axiosClient';
import useRemoteData from '../hooks/useRemoteData';
import GroupForm from '../components/docshare/GroupForm';
import Modal from '../components/docshare/Modal';
import { LoadingState, ErrorState } from '../components/docshare/ResourceState';
const roles = { OWNER: 'Chủ nhóm', MANAGER: 'Quản lý', MEMBER: 'Thành viên' };
function useAction(onSuccess) {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function run(fn) {
    if (lock.current) return false;
    lock.current = true; setBusy(true);
    try { const result = await fn(); if (result?.data?.message) toast.success(result.data.message); onSuccess?.(); return true; }
    catch (e) { toast.error(e.response?.data?.message || 'Không thực hiện được thao tác.'); return false; }
    finally { lock.current = false; setBusy(false); }
  }
  return { busy, run };
}
function Confirm({ title, text, action, onClose, onDone }) {
  const { busy, run } = useAction(() => { onClose(); onDone?.(); });
  return <Modal title={title} onClose={() => !busy && onClose()}><p className="mb-5 text-sm">{text}</p><div className="flex gap-3"><button className="ds-button-primary" disabled={busy} onClick={() => run(action)}>Xác nhận</button><button className="ds-button-outline" disabled={busy} onClick={onClose}>Hủy</button></div></Modal>;
}
function SharePicker({ group, onClose, onDone }) {
  const [source, setSource] = useState('mine');
  const [query, setQuery] = useState('');
  const { data = [], loading, error, retry } = useRemoteData(`/documents/${source}`);
  const { busy, run } = useAction();
  const [added, setAdded] = useState([]);
  const docs = data.filter(d => d.status === 'APPROVED' && (d.visibility !== 'PRIVATE' || d.user_id === group.viewer_id) && d.title.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')));
  return <Modal title="Chia sẻ tài liệu vào nhóm" onClose={() => !busy && onClose()}>
    <p className="mb-4 text-sm text-slate-500">Chỉ tài liệu đã duyệt. Chia sẻ tài liệu riêng tư của bạn sẽ cấp quyền đọc cho thành viên hiện tại và tương lai của nhóm, đến khi bạn gỡ chia sẻ hoặc rời nhóm.</p>
    <label className="block">Nguồn tài liệu<select className="ds-input my-2 w-full" value={source} onChange={e => setSource(e.target.value)}><option value="mine">Tài liệu của tôi</option><option value="saved">Tài liệu đã lưu</option></select></label>
    <input className="ds-input mb-4 w-full" aria-label="Tìm tài liệu để chia sẻ" placeholder="Tìm theo tên…" value={query} onChange={e => setQuery(e.target.value)} />
    {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={retry} /> : <div className="max-h-80 space-y-3 overflow-y-auto">{docs.length ? docs.map(d => <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"><span className="min-w-0 flex-1 break-words">{d.title} <small>({d.visibility === 'PRIVATE' ? 'Riêng tư' : 'Công khai'})</small></span><button className="ds-button-outline" disabled={busy || added.includes(d.id)} onClick={async () => { if (await run(() => axiosClient.post(`/groups/${group.id}/documents`, { document_id: d.id }))) { setAdded(ids => [...ids, d.id]); onDone(); } }}>{added.includes(d.id) ? 'Đã chia sẻ' : 'Chia sẻ'}</button></div>) : <p>Không có tài liệu phù hợp. Hãy tải lên hoặc lưu tài liệu đã được duyệt.</p>}</div>}
  </Modal>;
}
function Documents({ group }) {
  const { data = [], loading, error, retry } = useRemoteData(`/groups/${group.id}/documents`);
  const [sharing, setSharing] = useState(false);
  const [remove, setRemove] = useState(null);
  return <div className="space-y-4"><button className="ds-button-primary" onClick={() => setSharing(true)}>Chia sẻ tài liệu</button>
    {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={retry} /> : data.length ? data.map(row => <article className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-white p-4" key={row.document_id}><div className="min-w-0 flex-1"><Link className="break-words font-semibold text-blue-600" to={`/documents/${row.document_id}`}>{row.document.title}</Link><p className="mt-2 text-sm text-slate-500">{row.document.user?.name} · {row.document.visibility === 'PRIVATE' ? 'Riêng tư, được chủ tài liệu chia sẻ' : 'Công khai'}</p></div>{(group.role !== 'MEMBER' || row.shared_by === group.viewer_id) && <button className="ds-button-outline" onClick={() => setRemove(row)}>Gỡ khỏi nhóm</button>}</article>) : <p className="rounded-xl border border-dashed p-8 text-center">Chưa có tài liệu có thể xem trong nhóm.</p>}
    {sharing && <SharePicker group={group} onClose={() => setSharing(false)} onDone={retry} />}
    {remove && <Confirm title="Gỡ tài liệu khỏi nhóm?" text="Gỡ liên kết khỏi nhóm và các bộ sưu tập của nhóm, thu hồi quyền đọc được cấp qua nhóm này. Tài liệu gốc được giữ lại." action={() => axiosClient.delete(`/groups/${group.id}/documents/${remove.document_id}`)} onClose={() => setRemove(null)} onDone={retry} />}
  </div>;
}
function Members({ group, refresh }) {
  const [email, setEmail] = useState('');
  const [confirm, setConfirm] = useState(null);
  const { busy, run } = useAction(refresh);
  return <div className="space-y-5">
    {group.role !== 'MEMBER' && <form className="space-y-3 rounded-xl border border-blue-100 bg-white p-4" onSubmit={async e => { e.preventDefault(); if (await run(() => axiosClient.post(`/groups/${group.id}/invitations`, { email }))) setEmail(''); }}><label className="block">Email tài khoản cần mời<input type="email" required maxLength={254} className="ds-input mt-2 w-full" value={email} onChange={e => setEmail(e.target.value)} /></label><p className="text-sm text-slate-500">Lời mời trong ứng dụng, hiệu lực 7 ngày. Người được mời cần tài khoản đã xác thực.</p><button disabled={busy} className="ds-button-primary">Gửi lời mời</button></form>}
    <h2 className="font-bold">Thành viên ({group.members.length})</h2>
    {group.members.map(m => <article key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-white p-4"><div className="min-w-0"><Link className="break-words font-semibold text-blue-600" to={`/users/${m.user_id}`}>{m.user.name}</Link><p className="mt-1 text-sm text-slate-500">{roles[m.role]}{m.user_id === group.viewer_id ? ' · Bạn' : ''}</p></div><div className="flex flex-wrap gap-2">
      {group.role === 'OWNER' && m.role !== 'OWNER' && <><select aria-label={`Vai trò của ${m.user.name}`} className="ds-input text-sm" value={m.role} disabled={busy} onChange={e => run(() => axiosClient.patch(`/groups/${group.id}/members/${m.user_id}`, { role: e.target.value }))}><option value="MEMBER">Thành viên</option><option value="MANAGER">Quản lý</option></select><button className="ds-button-outline text-sm" onClick={() => setConfirm({ title: 'Chuyển quyền chủ nhóm?', text: `Chuyển quyền cho ${m.user.name}. Bạn sẽ trở thành thành viên và không còn quyền quản lý nhóm.`, action: () => axiosClient.post(`/groups/${group.id}/transfer`, { user_id: m.user_id }) })}>Chuyển chủ nhóm</button></>}
      {m.user_id !== group.viewer_id && m.role !== 'OWNER' && (group.role === 'OWNER' || (group.role === 'MANAGER' && m.role === 'MEMBER')) && <button className="ds-button-outline text-sm text-rose-600" onClick={() => setConfirm({ title: 'Đưa thành viên ra khỏi nhóm?', text: `${m.user.name} sẽ mất quyền truy cập nhóm và tài liệu chỉ được cấp qua nhóm.`, action: () => axiosClient.delete(`/groups/${group.id}/members/${m.user_id}`) })}>Xóa thành viên</button>}
    </div></article>)}
    {group.invitations.length > 0 && <><h2 className="font-bold">Lời mời đang chờ</h2>{group.invitations.map(inv => <div className="flex flex-wrap justify-between gap-3 rounded-xl border border-blue-100 p-4" key={inv.id}><span>{inv.user.name}</span><button disabled={busy} className="ds-button-outline" onClick={() => run(() => axiosClient.delete(`/groups/${group.id}/invitations/${inv.id}`))}>Thu hồi lời mời</button></div>)}</>}
    {confirm && <Confirm {...confirm} onClose={() => setConfirm(null)} onDone={refresh} />}
  </div>;
}
function GroupCollections({ group }) {
  const { data = [], loading, error, retry } = useRemoteData(`/groups/${group.id}/collections`);
  const shared = useRemoteData(`/groups/${group.id}/documents`);
  const [form, setForm] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [selection, setSelection] = useState({});
  const { busy, run } = useAction(retry);
  return <div className="space-y-4"><button className="ds-button-primary" onClick={() => setForm({})}>Tạo bộ sưu tập nhóm</button><p className="text-sm text-slate-500">Chỉ thành viên nhóm được xem. Thêm tài liệu đã được chia sẻ vào nhóm; thao tác này không tự cấp thêm quyền.</p>
    {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={retry} /> : data.length ? data.map(c => <article key={c.id} className="space-y-4 rounded-xl border border-blue-100 bg-white p-4"><h2 className="break-words text-lg font-bold">{c.name}</h2><p className="break-words text-sm text-slate-500">{c.description}</p>
      {c.items.length ? c.items.map(d => <div key={d.id} className="flex flex-wrap justify-between gap-3 border-b pb-2"><Link className="min-w-0 flex-1 break-words text-blue-600" to={`/documents/${d.id}`}>{d.title}</Link>{c.can_manage && <button className="text-sm text-rose-600" disabled={busy} onClick={() => run(() => axiosClient.delete(`/groups/${group.id}/collections/${c.id}/items/${d.id}`))}>Bỏ khỏi bộ</button>}</div>) : <p className="text-sm text-slate-500">Chưa có tài liệu có thể xem.</p>}
      {c.can_manage && <>
        {shared.error ? <ErrorState error={shared.error} onRetry={shared.retry} /> : <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); run(() => axiosClient.post(`/groups/${group.id}/collections/${c.id}/items`, { document_id: Number(selection[c.id]) })); }}><select aria-label={`Tài liệu cho ${c.name}`} className="ds-input min-w-0 flex-1" value={selection[c.id] || ''} onChange={e => setSelection(prev => ({ ...prev, [c.id]: e.target.value }))} required><option value="">Chọn tài liệu trong nhóm</option>{(shared.data || []).filter(row => !c.items.some(d => d.id === row.document_id)).map(row => <option key={row.document_id} value={row.document_id}>{row.document.title}</option>)}</select><button disabled={busy || shared.loading || !selection[c.id]} className="ds-button-primary">Thêm vào bộ</button></form>}
        <div className="flex gap-3"><button className="ds-button-outline" onClick={() => setForm(c)}>Sửa bộ</button><button className="ds-button-outline" onClick={() => setConfirm(c)}>Xóa bộ</button></div>
      </>}
    </article>) : <p className="rounded-xl border border-dashed p-8 text-center">Chưa có bộ sưu tập trong nhóm.</p>}
    {form && <GroupForm title={form.id ? 'Sửa bộ sưu tập nhóm' : 'Tạo bộ sưu tập nhóm'} initial={form} onClose={() => setForm(null)} onSave={async fields => { await axiosClient[form.id ? 'put' : 'post'](`/groups/${group.id}/collections${form.id ? `/${form.id}` : ''}`, fields); setForm(null); retry(); }} />}
    {confirm && <Confirm title="Xóa bộ sưu tập nhóm?" text="Tài liệu gốc và các tài liệu đã chia sẻ vào nhóm được giữ lại." action={() => axiosClient.delete(`/groups/${group.id}/collections/${confirm.id}`)} onClose={() => setConfirm(null)} onDone={retry} />}
  </div>;
}
function Discussion({ group }) {
  const [page, setPage] = useState(1);
  const { data, loading, error, retry } = useRemoteData(`/groups/${group.id}/posts?page=${page}`);
  const [content, setContent] = useState('');
  const [request, setRequest] = useState(() => crypto.randomUUID());
  const [confirm, setConfirm] = useState(null);
  const { busy, run } = useAction(retry);
  return <div className="space-y-4"><form className="space-y-3 rounded-xl border border-blue-100 bg-white p-4" onSubmit={async e => { e.preventDefault(); if (await run(() => axiosClient.post(`/groups/${group.id}/posts`, { content, request_id: request }))) { setContent(''); setRequest(crypto.randomUUID()); setPage(1); } }}><label className="block">Nội dung thảo luận<textarea className="ds-input mt-2 w-full" required maxLength={4000} rows={4} value={content} onChange={e => { setContent(e.target.value); setRequest(crypto.randomUUID()); }} /></label><button className="ds-button-primary" disabled={busy || !content.trim()}>Đăng thảo luận</button></form>
    {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={retry} /> : <>
      {data.posts.length ? data.posts.map(post => <article key={post.id} className="rounded-xl border border-blue-100 bg-white p-4"><div className="flex flex-wrap justify-between gap-3"><Link className="font-semibold text-blue-600" to={`/users/${post.user_id}`}>{post.user.name}</Link><time className="text-xs text-slate-500">{new Date(post.created_at).toLocaleString('vi-VN')}</time></div><p className="my-4 whitespace-pre-wrap break-words text-sm">{post.content}</p>{(post.user_id === group.viewer_id || group.role !== 'MEMBER') && <button className="text-sm text-rose-600" onClick={() => setConfirm(post)}>Xóa thảo luận</button>}</article>) : <p className="p-8 text-center">Chưa có thảo luận.</p>}
      <div className="flex items-center justify-center gap-3"><button disabled={page <= 1} className="ds-button-outline" onClick={() => setPage(p => p - 1)}>Trang trước</button><span>{page} / {data.totalPages}</span><button disabled={page >= data.totalPages} className="ds-button-outline" onClick={() => setPage(p => p + 1)}>Trang sau</button></div>
    </>}
    {confirm && <Confirm title="Xóa thảo luận?" text="Thảo luận này sẽ bị xóa khỏi nhóm." action={() => axiosClient.delete(`/groups/${group.id}/posts/${confirm.id}`)} onClose={() => setConfirm(null)} onDone={retry} />}
  </div>;
}
function Detail({ id }) {
  const { data: group, loading, error, retry } = useRemoteData(`/groups/${id}`);
  const [params, setParams] = useSearchParams();
  const tabs = { documents: 'Tài liệu', collections: 'Bộ sưu tập', members: 'Thành viên', discussion: 'Thảo luận' };
  const tab = Object.hasOwn(tabs, params.get('tab')) ? params.get('tab') : 'documents';
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const navigate = useNavigate();
  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={retry} />;
  return <div className="space-y-6"><Link className="text-sm text-blue-600" to="/groups">← Nhóm của tôi</Link>
    <section className="rounded-2xl border border-blue-100 bg-white p-5"><p className="text-sm text-blue-600">{roles[group.role]} · {group.members.length} thành viên</p><h1 className="my-3 break-words text-2xl font-bold">{group.name}</h1><p className="whitespace-pre-wrap break-words text-sm text-slate-500">{group.description}</p><div className="mt-4 flex flex-wrap gap-2">
      {group.role !== 'MEMBER' && <button className="ds-button-outline" onClick={() => setEditing(true)}>Sửa thông tin nhóm</button>}
      {group.role === 'OWNER' ? <button className="ds-button-outline text-rose-600" onClick={() => setConfirm({ title: 'Xóa nhóm học tập?', text: 'Xóa nhóm, thành viên, bộ sưu tập và thảo luận. Tài liệu gốc không bị xóa.', action: () => axiosClient.delete(`/groups/${id}`) })}>Xóa nhóm</button> : <button className="ds-button-outline" onClick={() => setConfirm({ title: 'Rời nhóm học tập?', text: 'Bạn sẽ mất quyền truy cập nhóm và tài liệu chỉ được cấp qua nhóm này. Tài liệu do bạn cấp quyền cho nhóm cũng sẽ ngừng chia sẻ.', action: () => axiosClient.delete(`/groups/${id}/members/${group.viewer_id}`) })}>Rời nhóm</button>}
    </div></section>
    <nav aria-label="Các mục nhóm" className="flex flex-wrap gap-2">{Object.entries(tabs).map(([key, label]) => <button key={key} className={tab === key ? 'ds-button-primary' : 'ds-button-outline'} aria-current={tab === key ? 'page' : undefined} onClick={() => setParams({ tab: key })}>{label}</button>)}</nav>
    {tab === 'documents' && <Documents group={group} />}{tab === 'members' && <Members group={group} refresh={retry} />}{tab === 'collections' && <GroupCollections group={group} />}{tab === 'discussion' && <Discussion group={group} />}
    {editing && <GroupForm title="Sửa thông tin nhóm" initial={group} onClose={() => setEditing(false)} onSave={async fields => { await axiosClient.put(`/groups/${id}`, fields); setEditing(false); retry(); }} />}
    {confirm && <Confirm {...confirm} onClose={() => setConfirm(null)} onDone={() => navigate('/groups')} />}
  </div>;
}
export default function GroupDetail() { const { id } = useParams(); return <Detail key={id} id={id} />; }
