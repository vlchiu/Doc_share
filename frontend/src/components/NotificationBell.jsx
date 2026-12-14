import { ErrorState, LoadingState } from "./docshare/ResourceState";
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { Bell, CheckCheck, Clock, ExternalLink } from "lucide-react";
import axiosClient from "../api/axiosClient";
import toast from "react-hot-toast";
import { createSequentialPoller } from "../utils/sequentialPoller";

function NotificationBell({ fullPage = false }) {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);
  const navigate = useNavigate();

  const pollerRef = useRef(null);
  const [revision, setRevision] = useState(0);
  const [marking, setMarking] = useState(false);

  const fetchNotifications = () => {
    setLoading(true);
    setError(null);
    return pollerRef.current?.check();
  };

  useEffect(() => {
    const poller = createSequentialPoller({
      intervalMs: 30000,
      task: signal => axiosClient.get('/notifications', { signal }),
      onResult: ({ data }) => {
        setNotifications(data.notifications || []);
        setUnread(data.unreadCount || 0);
        setError(null);
        setLoading(false);
      },
      onError: error => {
        setError({ status: error.response?.status || 0 });
        setLoading(false);
      },
    });
    pollerRef.current = poller;
    poller.check();
    const onFocus = () => poller.check();
    window.addEventListener('focus', onFocus);
    return () => {
      poller.stop();
      if (pollerRef.current === poller) pollerRef.current = null;
      window.removeEventListener('focus', onFocus);
    };
  }, [revision]);

  useEffect(() => {
    const handleClick = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleOpen = () => {
    setOpen(o => !o);
    if (!open) fetchNotifications();
  };

  const markAllRead = async () => {
    if (marking) return;
    setMarking(true);
    // Stop an older GET before marking read so it cannot restore a stale badge.
    const poller = pollerRef.current;
    poller?.stop();
    try {
      await axiosClient.put('/notifications/read-all');
      if (pollerRef.current !== poller) return;
      setUnread(0);
      setNotifications(rows => rows.map(row => ({ ...row, is_read: true })));
    } catch {
      toast.error('Không đánh dấu đã đọc được. Vui lòng thử lại.');
    } finally {
      if (pollerRef.current === poller) {
        setMarking(false);
        setRevision(value => value + 1);
      }
    }
  };

  const handleClickNotification = (n) => {
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div
      ref={ref}
      className="relative"
      onKeyDown={(e) => {
        if (!fullPage && e.key === "Escape") {
          setOpen(false);
          ref.current?.querySelector("button")?.focus();
        }
      }}
      onBlur={(e) => {
        // Disabling/removing a focused button can emit blur with no destination.
        // Only close for an actual focus move outside; mousedown/Escape handle dismissal.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {!fullPage && <Motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleOpen}
        disabled={marking}
        className="relative flex items-center justify-center w-10 h-10 rounded-full border border-slate-200/80 bg-white/80 hover:bg-white text-slate-700 hover:text-indigo-600 shadow-sm backdrop-blur-md transition-colors cursor-pointer"
        aria-label="Thông báo"
        aria-expanded={open}
        aria-controls="notification-list"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Motion.button>}

      <AnimatePresence>
        {(open || fullPage) && (
          <Motion.div
            id="notification-list"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className={fullPage
              ? "mx-auto max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white"
              : "fixed left-4 right-4 top-20 w-auto sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-96 rounded-2xl border border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-xl z-50 overflow-hidden"}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-slate-50/60">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-lg bg-indigo-50 text-indigo-600">
                  <Bell className="w-4 h-4" />
                </div>
                {fullPage
                  ? <h1 className="text-xl font-bold">Thông báo</h1>
                  : <span className="font-bold text-sm text-slate-800">Thông báo</span>}
              </div>
              {unread > 0 && !loading && !error && (
                <button className="text-xs font-semibold text-blue-600" disabled={marking} onClick={markAllRead}>
                  {marking ? 'Đang cập nhật…' : 'Đánh dấu tất cả đã đọc'}
                </button>
              )}
              {unread === 0 && notifications.length > 0 && (
                <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                  <CheckCheck className="w-3.5 h-3.5" /> Đã đọc hết
                </span>
              )}
            </div>

            {/* Notification List */}
            <div className={`divide-y divide-slate-100/80 ${fullPage ? "" : "max-h-[360px] overflow-y-auto"}`}>
              {error ? (
                <ErrorState error={error} onRetry={fetchNotifications} />
              ) : loading ? (
                <LoadingState />
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-2">
                    <Bell className="w-5 h-5 opacity-50" />
                  </div>
                  <p className="text-sm font-semibold text-slate-600">
                    Chưa có thông báo mới
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Các thông báo mới sẽ xuất hiện tại đây.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    type="button"
                    disabled={!n.link}
                    key={n.id}
                    onClick={() => handleClickNotification(n)}
                    className={`w-full group p-3.5 transition-colors text-left flex gap-3 items-start ${
                      n.link
                        ? "cursor-pointer hover:bg-indigo-50/50"
                        : "cursor-default"
                    } ${n.is_read ? "bg-transparent" : "bg-indigo-50/30"}`}
                  >
                    <div className="mt-1 shrink-0">
                      {!n.is_read ? (
                        <span className="block w-2 h-2 rounded-full bg-indigo-600 ring-4 ring-indigo-100" />
                      ) : (
                        <span className="block w-2 h-2 rounded-full bg-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`break-words text-xs leading-relaxed ${n.is_read ? "text-slate-600" : "text-slate-900 font-medium"}`}
                      >
                        {n.content}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-slate-400">
                        <Clock className="w-3 h-3" />
                        <span>
                          {new Date(n.created_at).toLocaleString("vi-VN")}
                        </span>
                        {n.link && (
                          <span className="ml-auto inline-flex items-center gap-0.5 text-indigo-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                            Xem <ExternalLink className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
            {!fullPage && (
              <Link className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-semibold text-emerald-800" to="/notifications" onClick={() => setOpen(false)}>
                Xem tất cả thông báo
              </Link>
            )}
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default NotificationBell;
