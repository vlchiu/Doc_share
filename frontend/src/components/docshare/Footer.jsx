import { Link } from "react-router-dom";
import { ArrowUp, BookOpen } from "lucide-react";

const links = [
  ["/documents", "Khám phá tài liệu"],
  ["/upload", "Chia sẻ tài liệu"],
  ["/ai-chat", "Trợ lý AI"],
  ["/web-search", "Tìm kiếm web"],
  ["/help", "Hướng dẫn"],
  ["/support", "Hỗ trợ"],
  ["/terms", "Điều khoản"],
  ["/privacy", "Quyền riêng tư"],
  ["/copyright", "Bản quyền"],
];

export default function Footer() {
  return (
    <footer className="border-t border-[var(--ds-line)] bg-[#f0f5f1] px-5 py-6 sm:px-7">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="max-w-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-[var(--ds-ink)]"
          >
            <BookOpen size={18} className="text-emerald-800" /> DocShare
          </Link>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ds-muted)]">
            Chia sẻ tri thức, kết nối cộng đồng. Khám phá tài liệu và học tập
            cùng AI.
          </p>
        </div>
        <nav
          aria-label="Liên kết chân trang"
          className="flex max-w-2xl flex-wrap gap-x-6 gap-y-3 text-xs text-[var(--ds-muted)]"
        >
          {links.map(([to, label]) => (
            <Link key={to} to={to} className="transition hover:text-emerald-800">
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ds-line)] pt-4 text-xs text-[var(--ds-muted)]">
        <p>
          © {new Date().getFullYear()} DocShare · Chia sẻ tri thức, kiến tạo
          tương lai.
        </p>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-emerald-800 hover:bg-emerald-50"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "instant" });
            document
              .getElementById("main-content")
              ?.focus({ preventScroll: true });
          }}
        >
          Về đầu trang <ArrowUp size={14} />
        </button>
      </div>
    </footer>
  );
}
