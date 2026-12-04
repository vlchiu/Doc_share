import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
export default function useInboxPoll(url, interval = 10000) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    let timer, running = false;
    async function poll() {
      if (running || controller.signal.aborted) return;
      clearTimeout(timer);
      running = true;
      try {
        const result = await axiosClient.get(url, { signal: controller.signal });
        if (!controller.signal.aborted) { setData(result.data); setError(''); }
      } catch (e) {
        if (!controller.signal.aborted) setError(e.response?.data?.message || 'Chưa tải được tin nhắn.');
      } finally {
        running = false;
        if (!controller.signal.aborted) timer = setTimeout(poll, interval);
      }
    }
    poll();
    const focus = () => { if (document.visibilityState === 'visible') poll(); };
    window.addEventListener('focus', focus);
    window.addEventListener('docshare-message-read', focus);
    return () => { controller.abort(); clearTimeout(timer); window.removeEventListener('focus', focus); window.removeEventListener('docshare-message-read', focus); };
  }, [url, interval, revision]);
  return { data, error, retry: () => setRevision(value => value + 1) };
}
