"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Poppins } from "next/font/google";

/*
  Setup
  1. npm i lottie-react
  2. Put the three JSON files in /public/lottie/
       onboarding-network.json, onboarding-share.json, onboarding-earn.json
*/

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });

// lottie-web needs the browser, so it is loaded on the client only
const Lottie = dynamic(
  () => import("lottie-react").then((module) => module.Lottie),
  { ssr: false }
);

type Slide = {
  eyebrow: string;
  title: string;
  copy: string;
  src: string;
  label: string;
  restFrame: number; // frame shown when reduced motion is on
};

const slides: Slide[] = [
  {
    eyebrow: "Grow your network",
    title: "Invite. Connect. Earn.",
    copy: "Bring trusted sellers into the Koombo community and grow an income network that moves with you.",
    src: "/lottie/onboarding-network.json",
    label: "Three people connected to a coin in the middle",
    restFrame: 95,
  },
  {
    eyebrow: "Share with ease",
    title: "Turn products into opportunities.",
    copy: "Discover hot products, create your unique links, and share them wherever your community is.",
    src: "/lottie/onboarding-share.json",
    label: "A phone showing a product with a share button",
    restFrame: 96,
  },
  {
    eyebrow: "Track every win",
    title: "See your hustle grow.",
    copy: "Follow invitations, active sellers and commissions in one beautifully simple dashboard.",
    src: "/lottie/onboarding-earn.json",
    label: "A weekly earnings chart that keeps going up",
    restFrame: 100,
  },
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

function Brand() {
  const [failed, setFailed] = useState(false);
  return (
    <Link href="/" className="brand" aria-label="Koombo home">
      {failed ? (
        <>
          <span className="brand-mark">K</span>
          <strong>Koombo</strong>
        </>
      ) : (
        <img src="/logo.png" alt="Koombo" onError={() => setFailed(true)} />
      )}
    </Link>
  );
}

function Arrow() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function OnboardingPage() {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [data, setData] = useState<Record<string, object>>({});
  const reduced = useReducedMotion();
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const slide = slides[index];
  const last = index === slides.length - 1;

  // Load every animation up front so slides switch without a pause
  useEffect(() => {
    let alive = true;
    slides.forEach((s) => {
      fetch(s.src)
        .then((r) => r.json())
        .then((json) => alive && setData((d) => ({ ...d, [s.src]: json })))
        .catch(() => {});
    });
    return () => {
      alive = false;
    };
  }, []);

  const go = useCallback((next: number) => {
    setIndex((current) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, next));
      if (clamped !== current) setDir(clamped > current ? 1 : -1);
      return clamped;
    });
  }, []);

  // Keyboard: arrow keys move between screens
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  // Swipe on touch screens
  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(index + (dx < 0 ? 1 : -1));
  };

  const animation = data[slide.src];

  return (
    <main className={`${poppins.className} ob`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <style>{css}</style>

      <div className="ob-bg" aria-hidden="true">
        <span className="ob-blob ob-blob-a" />
        <span className="ob-blob ob-blob-b" />
      </div>

      <header className="ob-header">
        <Brand />
        <Link href="/signin" className="ob-skip">
          Skip
        </Link>
      </header>

      {/* Progress segments */}
      <div className="ob-progress" role="progressbar" aria-valuemin={1} aria-valuemax={slides.length} aria-valuenow={index + 1} aria-label={`Screen ${index + 1} of ${slides.length}`}>
        {slides.map((s, i) => (
          <span key={s.src} className={i <= index ? "on" : ""} />
        ))}
      </div>

      <section className="ob-content" aria-live="polite">
        <div key={slide.src} className={`ob-slide ${dir === 1 ? "from-right" : "from-left"}`}>
          <div className="ob-stage" role="img" aria-label={slide.label}>
            {animation ? (
              <Lottie
                src={animation}
                loop={!reduced}
                autoplay={!reduced}
                segment={reduced ? [slide.restFrame, slide.restFrame + 1] : undefined}
                rendererSettings={{ preserveAspectRatio: "xMidYMid meet" }}
                style={{ width: "100%", height: "100%" }}
              />
            ) : (
              <span className="ob-loading" aria-hidden="true" />
            )}
          </div>

          <div className="ob-copy">
            <span className="ob-eyebrow">{slide.eyebrow}</span>
            <h1>{slide.title}</h1>
            <p>{slide.copy}</p>
          </div>
        </div>
      </section>

      <footer className="ob-footer">
        <div className="ob-dots">
          {slides.map((s, i) => (
            <button key={s.src} type="button" className={i === index ? "active" : ""} onClick={() => go(i)} aria-label={`Go to screen ${i + 1}`} aria-current={i === index} />
          ))}
        </div>

        <div className="ob-actions">
          {index > 0 && (
            <button type="button" className="ob-back" onClick={() => go(index - 1)}>
              Back
            </button>
          )}
          {last ? (
            <Link className="ob-primary" href="/signup">
              Get started <Arrow />
            </Link>
          ) : (
            <button type="button" className="ob-primary" onClick={() => go(index + 1)}>
              Next <Arrow />
            </button>
          )}
        </div>
      </footer>
    </main>
  );
}

const css = `
.ob{position:relative;display:flex;flex-direction:column;min-height:100svh;background:#fff;color:#27272A;overflow:hidden;padding:0 20px env(safe-area-inset-bottom)}
.ob-bg{position:absolute;inset:0;pointer-events:none}
.ob-blob{position:absolute;border-radius:9999px;filter:blur(90px)}
.ob-blob-a{width:380px;height:380px;right:-120px;top:-100px;background:#EDE9FE}
.ob-blob-b{width:340px;height:340px;left:-120px;bottom:-80px;background:#F5F3FF}

.ob-header{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;max-width:1040px;width:100%;margin:0 auto;padding:20px 0 12px}
.brand{display:inline-flex;align-items:center;gap:8px;color:#27272A;text-decoration:none}
.brand img{height:34px;width:auto;object-fit:contain}
.brand-mark{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#6D28D9;color:#fff;font-weight:800}
.ob-skip{font-size:15px;font-weight:600;color:#52525B;text-decoration:none;padding:8px 14px;border-radius:9999px;transition:background .2s,color .2s}
.ob-skip:hover{background:#F5F3FF;color:#5B21B6}

.ob-progress{position:relative;z-index:2;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:1040px;width:100%;margin:0 auto 8px}
.ob-progress span{height:4px;border-radius:9999px;background:#E4E4E7;overflow:hidden;position:relative}
.ob-progress span::after{content:"";position:absolute;inset:0;background:#6D28D9;border-radius:inherit;transform:scaleX(0);transform-origin:left;transition:transform .5s cubic-bezier(.16,1,.3,1)}
.ob-progress span.on::after{transform:scaleX(1)}

.ob-content{position:relative;z-index:1;flex:1;display:flex;align-items:center;justify-content:center;max-width:1040px;width:100%;margin:0 auto}
.ob-slide{display:grid;gap:20px;width:100%;align-items:center;justify-items:center;text-align:center;padding:8px 0}
.ob-slide.from-right{animation:obInRight .55s cubic-bezier(.16,1,.3,1) both}
.ob-slide.from-left{animation:obInLeft .55s cubic-bezier(.16,1,.3,1) both}
@keyframes obInRight{from{opacity:0;transform:translateX(48px)}to{opacity:1;transform:none}}
@keyframes obInLeft{from{opacity:0;transform:translateX(-48px)}to{opacity:1;transform:none}}

.ob-stage{width:min(78vw,340px);aspect-ratio:1;display:grid;place-items:center}
.ob-loading{width:56%;aspect-ratio:1;border-radius:9999px;background:linear-gradient(110deg,#F5F3FF 8%,#EDE9FE 18%,#F5F3FF 33%);background-size:200% 100%;animation:obShimmer 1.4s linear infinite}
@keyframes obShimmer{to{background-position:-200% 0}}

.ob-copy{max-width:460px}
.ob-eyebrow{display:inline-block;padding:6px 14px;border-radius:9999px;background:#EDE9FE;color:#5B21B6;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
.ob-copy h1{margin:16px 0 0;font-size:clamp(1.875rem,6vw,2.5rem);font-weight:800;line-height:1.1;letter-spacing:-.03em;color:#27272A}
.ob-copy p{margin:14px 0 0;font-size:1.0625rem;line-height:1.65;color:#52525B}

.ob-footer{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:16px;max-width:1040px;width:100%;margin:0 auto;padding:16px 0 24px}
.ob-dots{display:flex;align-items:center;gap:8px}
.ob-dots button{width:8px;height:8px;padding:0;border:0;border-radius:9999px;background:#D4D4D8;cursor:pointer;transition:width .35s cubic-bezier(.16,1,.3,1),background .3s}
.ob-dots button.active{width:28px;background:#6D28D9}
.ob-actions{display:flex;align-items:center;gap:10px}
.ob-back{height:52px;padding:0 20px;border-radius:9999px;border:1px solid #E4E4E7;background:#fff;color:#27272A;font:inherit;font-size:1rem;font-weight:600;cursor:pointer;transition:background .2s,border-color .2s}
.ob-back:hover{background:#F5F3FF;border-color:#C4B5FD}
.ob-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:52px;padding:0 28px;border:0;border-radius:9999px;background:#5B21B6;color:#fff;font:inherit;font-size:1.0625rem;font-weight:600;text-decoration:none;cursor:pointer;box-shadow:0 14px 28px -12px rgba(91,33,182,.65);transition:transform .25s cubic-bezier(.34,1.56,.64,1),background .2s}
.ob-primary:hover{background:#4C1D95;transform:translateY(-2px)}
.ob-primary:active{transform:scale(.97)}
.ob-primary svg{transition:transform .25s}
.ob-primary:hover svg{transform:translateX(3px)}
.ob button:focus-visible,.ob a:focus-visible{outline:2px solid #6D28D9;outline-offset:3px}

@media (min-width:1024px){
  .ob-slide{grid-template-columns:1fr 1fr;gap:56px;text-align:left;justify-items:stretch}
  .ob-stage{width:min(100%,460px);justify-self:center}
  .ob-copy{max-width:none}
  .ob-copy h1{font-size:3.25rem}
  .ob-copy p{font-size:1.1875rem}
}
@media (prefers-reduced-motion:reduce){
  .ob *,.ob *::before,.ob *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
}
`;
