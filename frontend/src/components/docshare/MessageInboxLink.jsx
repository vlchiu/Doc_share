import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import useInboxPoll from '../../hooks/useInboxPoll';
export default function MessageInboxLink() {
  const { data } = useInboxPoll('/messages/unread', 15000);
  const count = Number.isSafeInteger(data?.count) ? data.count : 0;
  return <Link to='/messages' className='relative rounded-lg p-2 text-blue-700' aria-label={`Tin nhắn${count ? `, ${count} chưa đọc` : ''}`}>
    <MessageCircle size={22} />
    {count > 0 && <span className='absolute -right-1 -top-1 rounded-full bg-rose-600 px-1 text-xs text-white'>{count > 99 ? '99+' : count}</span>}
  </Link>;
}
