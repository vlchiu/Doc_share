import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

export default function CollectionChat({ collection }) {
  const [selected, setSelected] = useState(() => collection.items.slice(0, 8).map(item => item.document.id));
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  async function ask(event) {
    event.preventDefault();
    if (busy || !selected.length || !question.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const { data } = await axiosClient.post(`/collections/${collection.id}/ask`, {
        message: question.trim(), documentIds: selected,
      }, { signal: controller.signal, timeout: 55000 });
      if (!controller.signal.aborted) setResult(data);
    } catch (e) {
      if (!controller.signal.aborted) setError(e.response?.data?.message || 'Chưa nhận được câu trả lời. Bạn có thể thử lại.');
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }
  return <section className='rounded-2xl border border-blue-100 bg-white p-5' aria-label='Hỏi AI về bộ sưu tập'>
    <h2 className='text-lg font-semibold'>Hỏi AI về bộ sưu tập</h2>
    <p className='my-2 text-sm text-slate-600'>Chọn tối đa 8 tài liệu PDF có văn bản, DOCX hoặc TXT. Mỗi tệp tối đa 10 MB, 200 trang PDF và 200.000 ký tự. Câu trả lời có đoạn trích để bạn kiểm tra nguồn.</p>
    <p className='mb-4 text-sm text-slate-500'>Mỗi câu hỏi độc lập; kết quả chỉ giữ khi đang mở trang. Lượt trả lời thành công dùng hạn mức AI của tài khoản.</p>
    <form onSubmit={ask} className='space-y-4'>
      <fieldset disabled={busy}>
        <legend className='mb-2 font-medium'>Tài liệu dùng để trả lời ({selected.length}/8)</legend>
        <div className='max-h-52 space-y-2 overflow-y-auto'>
          {collection.items.length ? collection.items.map(({ document: doc }) => <label key={doc.id} className='flex items-start gap-2 text-sm'>
            <input type='checkbox' className='mt-1' checked={selected.includes(doc.id)} disabled={!selected.includes(doc.id) && selected.length >= 8}
              onChange={event => { setResult(null); setSelected(previous => event.target.checked ? [...previous, doc.id] : previous.filter(id => id !== doc.id)); }} />
            <span className='min-w-0 break-words'>{doc.title}</span>
          </label>) : <p className='text-sm text-slate-500'>Thêm tài liệu vào bộ sưu tập để đặt câu hỏi.</p>}
        </div>
      </fieldset>
      <label className='block'>Câu hỏi về các tài liệu đã chọn
        <textarea className='ds-input mt-2 w-full' rows={3} maxLength={4000} required value={question} disabled={busy}
          placeholder='Ví dụ: Các tài liệu giải thích thuật toán tìm kiếm nhị phân như thế nào?'
          onChange={event => setQuestion(event.target.value)} />
      </label>
      <div className='flex flex-wrap items-center gap-3'>
        <button className='ds-button-primary' disabled={busy || !selected.length || !question.trim()}>{busy ? 'Đang đọc tài liệu…' : 'Hỏi AI'}</button>
        {busy && <button type='button' className='ds-button-outline' onClick={() => { request.current?.abort(); setBusy(false); }}>Dừng chờ</button>}
      </div>
    </form>
    {error && <p role='alert' className='mt-4 text-rose-700'>{error}</p>}
    {result && <div className='mt-5 space-y-4' aria-live='polite'>
      <p className='whitespace-pre-wrap break-words text-slate-800'>{result.reply || result.message}</p>
      {!!result.sources?.length && <div className='space-y-3'><h3 className='font-semibold'>Nguồn trích dẫn</h3>{result.sources.map(source => <article key={source.id} className='rounded-xl border border-slate-200 p-3'>
        <Link className='break-words font-medium text-blue-700' to={`/documents/${source.documentId}`}>[{source.id}] {source.title}</Link>
        <p className='my-1 text-xs text-slate-500'>{source.page ? `Trang ${source.page}` : `Đoạn ${source.chunk}`}</p>
        <blockquote className='whitespace-pre-wrap break-words text-sm text-slate-600'>{source.excerpt}</blockquote>
      </article>)}</div>}
      {!!result.skipped?.length && <div className='rounded-xl bg-amber-50 p-3 text-sm'><h3 className='font-medium'>Tài liệu chưa được dùng</h3><ul className='mt-2 space-y-1'>{result.skipped.map(doc => <li className='break-words' key={doc.documentId}>{doc.title}: {doc.reason}</li>)}</ul></div>}
    </div>}
  </section>;
}
