import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import toast from 'react-hot-toast';
import useRemoteData from '../hooks/useRemoteData';
import GroupForm from '../components/docshare/GroupForm';
import { LoadingState, ErrorState } from '../components/docshare/ResourceState';
const roles = { OWNER: 'Chủ nhóm', MANAGER: 'Quản lý', MEMBER: 'Thành viên' };
function List({ invitations }) {
  const { data = [], loading, error, retry } = useRemoteData(invitations ? '/groups/invitations' : '/groups');
  const [busy, setBusy] = useState(null);
  const navigate = useNavigate();
  async function respond(id, action) {
    if (busy) return; setBusy(id);
    try {
      const { data } = await axiosClient.post(`/groups/invitations/${id}/respond`, { action });
      toast.success(data.message);
      if (action === 'accept') navigate(`/groups/${data.group_id}`); else retry();
    } catch (e) { toast.error(e.response?.data?.message || 'Không phản hồi được lời mời.'); }
    finally { setBusy(null); }
  }
  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={retry} />;
  if (!data.length) return <p className="rounded-xl border border-dashed p-8 text-center">{invitations ? 'Không có lời mời đang chờ.' : 'Bạn chưa tham gia nhóm nào. Tạo nhóm hoặc chấp nhận lời mời để bắt đầu.'}</p>;
  return <div className="grid gap-4 sm:grid-cols-2">{data.map(row => <article className="min-w-0 rounded-2xl border border-blue-100 bg-white p-5" key={row.id}>
    {invitations ? <>
      <h2 className="break-words text-lg font-bold">{row.group.name}</h2><p className="my-2 break-words text-sm text-slate-500">{row.group.description}</p>
      <p className="text-sm">Lời mời từ {row.inviter.name} · Hết hạn {new Date(row.expires_at).toLocaleDateString('vi-VN')}</p>
      <div className="mt-4 flex flex-wrap gap-2"><button className="ds-button-primary" disabled={!!busy} onClick={() => respond(row.id, 'accept')}>Chấp nhận</button><button className="ds-button-outline" disabled={!!busy} onClick={() => respond(row.id, 'decline')}>Từ chối</button></div>
    </> : <>
      <p className="text-sm text-blue-600">{roles[row.members[0]?.role]}</p><h2 className="my-2 break-words text-lg font-bold"><Link to={`/groups/${row.id}`}>{row.name}</Link></h2><p className="line-clamp-3 break-words text-sm text-slate-500">{row.description || 'Chưa có mô tả'}</p><p className="mt-3 text-sm">{row._count.members} thành viên</p>
    </>}
  </article>)}</div>;
}
export default function Groups() {
  const [params, setParams] = useSearchParams();
  const invitations = params.get('tab') === 'invitations';
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-bold">Nhóm học tập</h1><p className="mt-2 text-slate-500">Chia sẻ tài liệu, tổ chức bộ sưu tập và thảo luận cùng nhau.</p></div><button className="ds-button-primary" onClick={() => setCreating(true)}>Tạo nhóm</button></div>
    <nav className="flex gap-3" aria-label="Danh sách nhóm"><button className={!invitations ? 'ds-button-primary' : 'ds-button-outline'} aria-current={!invitations ? 'page' : undefined} onClick={() => setParams({})}>Nhóm của tôi</button><button className={invitations ? 'ds-button-primary' : 'ds-button-outline'} aria-current={invitations ? 'page' : undefined} onClick={() => setParams({ tab: 'invitations' })}>Lời mời</button></nav>
    <List key={String(invitations)} invitations={invitations} />
    {creating && <GroupForm title="Tạo nhóm học tập" onClose={() => setCreating(false)} onSave={async fields => { const { data } = await axiosClient.post('/groups', fields); navigate(`/groups/${data.id}`); }} />}
  </div>;
}
