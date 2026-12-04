import { useState } from 'react';
import axiosClient from '../../api/axiosClient';
import toast from 'react-hot-toast';
export default function DocumentPrivacy({ doc, onChanged }) {
  const [value, setValue] = useState(doc.visibility || 'PUBLIC');
  const [busy, setBusy] = useState(false);
  return <section className="my-4 rounded-xl border border-blue-100 bg-white p-4">
    <h2 className="font-semibold">Quyền hiển thị tài liệu</h2>
    <p className="my-3 text-sm text-slate-500">Tài liệu riêng tư chỉ dành cho bạn, quản trị viên và nhóm bạn chủ động chia sẻ sau khi tài liệu được duyệt. Chuyển riêng tư giữ các quyền chia sẻ nhóm đã cấp; gỡ tài liệu trong nhóm để thu hồi quyền đó.</p>
    <form className="flex flex-wrap gap-3" onSubmit={async e => {
      e.preventDefault(); if (busy) return; setBusy(true);
      try { await axiosClient.patch(`/documents/${doc.id}/visibility`, { visibility: value }); toast.success('Đã cập nhật quyền hiển thị.'); onChanged(); }
      catch (error) { toast.error(error.response?.data?.message || 'Không cập nhật được quyền.'); }
      finally { setBusy(false); }
    }}>
      <select aria-label="Quyền hiển thị tài liệu" className="ds-input" value={value} onChange={e => setValue(e.target.value)}><option value="PUBLIC">Công khai sau khi duyệt</option><option value="PRIVATE">Riêng tư / chia sẻ qua nhóm</option></select>
      <button disabled={busy || value === (doc.visibility || 'PUBLIC')} className="ds-button-primary">Lưu quyền hiển thị</button>
    </form>
  </section>;
}
