import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import ReactMarkdown from "react-markdown";

export default function ChatAnswer({ content, reveal }) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(0);
  const animate = reveal && !reducedMotion && visible < content.length;
  useEffect(() => {
    if (!animate) return;
    const characters = Array.from(
      new Intl.Segmenter("vi").segment(content),
      ({ index, segment }) => index + segment.length,
    );
    const duration = Math.min(1500, Math.max(250, characters.length * 11));
    const start = performance.now();
    const timer = setInterval(() => {
      const count = Math.floor(((performance.now() - start) / duration) * characters.length);
      if (count >= characters.length) {
        setVisible(content.length);
        clearInterval(timer);
      } else if (count > 0) {
        setVisible(characters[count - 1]);
      }
    }, 30);
    return () => clearInterval(timer);
  }, [animate, content]);

  return animate ? (
    <>
      <span className="sr-only">{content}</span>
      <div className="ds-reveal-text" aria-hidden="true">{content.slice(0, visible)}</div>
    </>
  ) : <ReactMarkdown>{content}</ReactMarkdown>;
}
