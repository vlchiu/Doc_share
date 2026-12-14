import { BookOpen } from "lucide-react";
import { Link } from "react-router-dom";

export default function Brand() {
  return (
    <Link
      to="/"
      className="ds-brand inline-flex shrink-0 items-center gap-2.5 text-xl font-extrabold tracking-tight text-[#111c3c] no-underline"
      aria-label="DocShare — Trang chủ"
    >
      <span className="ds-brand-mark"><BookOpen size={23} aria-hidden="true" /></span>
      <span>DocShare <span className="ds-brand-ai">AI</span></span>
    </Link>
  );
}
