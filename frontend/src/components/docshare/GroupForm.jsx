import { useState } from 'react';
import Modal from './Modal';
export default function GroupForm({ title, initial, onSave, onClose }) {
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <Modal title={title} onClose={() => !busy && onClose()}>
    <form className="space-y-4" onSubmit={async e => {
      e.preventDefault(); if (busy) return; setBusy(true); setError('');
      try { await onSave({ name, description }); }
      catch (e) { setError(e.response?.data?.message || 'Không lưu được. Vui lòng thử lại.'); }
      finally { setBusy(false); }
    }}>
      <label className="block">Tên<input className="ds-input mt-2 w-full" required maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label>
      <label className="block">Mô tả<textarea className="ds-input mt-2 w-full" rows={4} maxLength={2000} value={description} onChange={e => setDescription(e.target.value)} /></label>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <button className="ds-button-primary" disabled={busy || !name.trim()}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
    </form>
  </Modal>;
}
