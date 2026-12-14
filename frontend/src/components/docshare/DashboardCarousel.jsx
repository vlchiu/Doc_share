import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { ArrowUpRight, FileText, FolderOpen, Sparkles, UserRound, Users } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";

const slides = [
  { theme: "ai", label: "ChatAI", icon: Sparkles, title: "Đọc ít hơn. Hiểu nhiều hơn.", description: "Khám phá kiến thức từ tài liệu cùng trợ lý AI.", action: "Hỏi DocShare AI", to: "/ai-chat" },
  { theme: "library", label: "Quản lý tài liệu", icon: FolderOpen, title: "Mọi tài liệu. Một không gian.", description: "Lưu trữ và sắp xếp tài liệu theo cách của bạn.", action: "Khám phá thư viện", to: "/documents" },
  { theme: "community", label: "Chia sẻ tài liệu", icon: Users, title: "Chia sẻ tri thức. Kết nối cộng đồng.", description: "Học tập và trao đổi tài liệu cùng bạn bè.", action: "Tham gia nhóm", to: "/groups" },
];

function SlideArt({ theme, icon }) {
  const Icon = icon;
  const Detail = theme === "community" ? UserRound : FileText;
  return (
    <div className="ds-slide-art" aria-hidden="true">
      <span className="ds-slide-orbit" />
      <span className="ds-slide-tile ds-slide-tile-back"><Detail /></span>
      <span className="ds-slide-tile ds-slide-tile-front"><Icon /></span>
      <span className="ds-slide-tile ds-slide-tile-small"><Detail /></span>
    </div>
  );
}

export default function DashboardCarousel() {
  const id = useId();
  const reducedMotion = useReducedMotion();
  const [swiper, setSwiper] = useState(null);
  const [current, setCurrent] = useState(0);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  const stopped = hidden || reducedMotion || hover || focus || dragging;

  useEffect(() => {
    if (!swiper || swiper.destroyed) return;
    if (stopped) swiper.autoplay.stop();
    else swiper.autoplay.start();
  }, [swiper, stopped]);

  function goTo(index) {
    if (!swiper || swiper.animating || index === current) return;
    swiper.slideToLoop(index);
  }

  return (
    <section
      className="ds-carousel"
      aria-label="Khám phá các tính năng của DocShare"
      aria-roledescription="Băng chuyền"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false);
      }}
    >
      <Swiper
        id={id}
        modules={[Autoplay]}
        onSwiper={setSwiper}
        onRealIndexChange={(instance) => setCurrent(instance.realIndex)}
        onTouchStart={() => setDragging(true)}
        onTouchEnd={() => setDragging(false)}
        autoplay={{ enabled: false, delay: 2000, waitForTransition: false, disableOnInteraction: false }}
        loop
        grabCursor
        speed={reducedMotion ? 0 : 560}
      >
        {slides.map(({ theme, label, icon, title, description, action, to }, index) => {
          const Icon = icon;
          return (
            <SwiperSlide key={theme} aria-hidden={index !== current} role="group" aria-label={label}>
              <div className={`ds-carousel-slide ds-slide-${theme}`}>
                <div className="ds-slide-copy">
                  <span className="ds-slide-label"><Icon size={16} /> {label}</span>
                  <h2>{title}</h2>
                  <p>{description}</p>
                  <Link className="ds-slide-cta" to={to} tabIndex={index === current ? 0 : -1}>
                    {action}<ArrowUpRight size={16} />
                  </Link>
                </div>
                <SlideArt theme={theme} icon={icon} />
              </div>
            </SwiperSlide>
          );
        })}
      </Swiper>
      <div className="ds-carousel-controls">
        <div className="ds-carousel-dots" role="group" aria-label="Chọn slide">
          {slides.map(({ theme, label }, index) => (
            <button key={theme} type="button" aria-label={label} aria-controls={id} aria-current={index === current ? "true" : undefined} onClick={() => goTo(index)} />
          ))}
        </div>
      </div>
    </section>
  );
}
