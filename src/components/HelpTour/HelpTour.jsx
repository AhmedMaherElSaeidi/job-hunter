import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Icon from "../Icon/Icon";
import { TOUR_STEPS } from "../../constants/tourSteps";
import { useTourStore } from "../../hooks/useTourStore";
import { placeCard, TOUR_PAD } from "../../utils/tourPlacement";
import "./HelpTour.scss";

const LAST = TOUR_STEPS.length - 1;
const DRAWER_SETTLE_MS = 230; // matches .sidenav 0.2s slide transition
const GIVE_UP_MS = 250;

const unionRect = (els) => {
  const rects = els.map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
  if (!rects.length) return null;
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  const right = Math.max(...rects.map((r) => r.right));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return { x: Math.round(left), y: Math.round(top), w: Math.round(right - left), h: Math.round(bottom - top) };
};
const sameRect = (a, b) => a === b || (a && b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h);

/** The guided tour: gently dims the page, highlights one section, and explains it. */
export default function HelpTour({ openMenu, closeMenu }) {
  const open = useTourStore((s) => s.open);
  return open ? <Tour openMenu={openMenu} closeMenu={closeMenu} /> : null;
}

function Tour({ openMenu, closeMenu }) {
  const index = useTourStore((s) => s.step);
  const { go, stop } = useTourStore.getState();
  const step = TOUR_STEPS[index] || TOUR_STEPS[0];
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const titleId = useId();
  const maskId = useId();
  const cardRef = useRef(null);
  const from = useRef(pathname);
  const prevDrawer = useRef(false);

  const [rect, setRect] = useState(null);
  const [scrolling, setScrolling] = useState(false);
  const [card, setCard] = useState({ w: 340, h: 190 });
  const [view, setView] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));

  const finish = useCallback(() => {
    closeMenu();
    if (from.current !== pathname) navigate(from.current);
    stop();
  }, [closeMenu, pathname, navigate, stop]);

  const next = useCallback(() => (index >= LAST ? finish() : go(index + 1)), [index, finish, go]);
  const back = useCallback(() => index > 0 && go(index - 1), [index, go]);

  // Navigate and open/close the drawer as needed, then measure the target once layout/drawer settles.
  useEffect(() => {
    if (pathname !== step.route) {
      const id = requestAnimationFrame(() => setRect(null));
      navigate(step.route);
      return () => cancelAnimationFrame(id);
    }

    const drawerChanging = Boolean(step.drawer) !== prevDrawer.current;
    prevDrawer.current = Boolean(step.drawer);
    if (step.drawer) openMenu();
    else closeMenu();

    if (!step.target) {
      const id = requestAnimationFrame(() => setRect(null));
      return () => cancelAnimationFrame(id);
    }

    let cancelled = false;
    let rafId = 0;
    let scrollRafId = 0;
    let targetObs = null;
    let scrollClear = 0;
    let settlingScroll = false;
    const started = performance.now();

    const measure = () => {
      if (cancelled) return;
      const els = [...document.querySelectorAll(step.target)];
      const nextRect = unionRect(els);
      if (nextRect) {
        setRect((prev) => (sameRect(prev, nextRect) ? prev : nextRect));
      }
    };

    const onScrollOrResize = () => {
      if (settlingScroll) return;
      setScrolling(true);
      clearTimeout(scrollClear);
      scrollClear = setTimeout(() => setScrolling(false), 120);
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setView({ w: window.innerWidth, h: window.innerHeight });
        measure();
      });
    };

    const attach = () => {
      if (cancelled) return;
      const els = [...document.querySelectorAll(step.target)];
      const initial = unionRect(els);
      if (!initial) {
        if (performance.now() - started > GIVE_UP_MS) {
          setRect(null);
          return;
        }
        rafId = requestAnimationFrame(attach);
        return;
      }

      const inView = initial.y >= 16 && initial.y + initial.h <= window.innerHeight - 16;
      if (!inView) {
        settlingScroll = true;
        if (els.length === 1) {
          const block = initial.h > window.innerHeight * 0.6 ? "start" : "center";
          els[0].scrollIntoView({ block, inline: "nearest", behavior: "instant" });
        } else {
          const delta = initial.y + initial.h / 2 - window.innerHeight / 2;
          window.scrollBy({ top: delta, behavior: "instant" });
        }
        scrollRafId = requestAnimationFrame(() => {
          settlingScroll = false;
          measure();
        });
      } else {
        measure();
      }

      targetObs = new ResizeObserver(measure);
      els.forEach((el) => targetObs.observe(el));
    };

    const delay = drawerChanging ? DRAWER_SETTLE_MS : 0;
    if (drawerChanging) {
      rafId = requestAnimationFrame(() => setRect(null));
    }
    const timer = setTimeout(attach, delay);

    window.addEventListener("scroll", onScrollOrResize, { passive: true, capture: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearTimeout(scrollClear);
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(scrollRafId);
      targetObs?.disconnect();
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [step, pathname, navigate, openMenu, closeMenu]);

  // Keyboard navigation: arrows move, Esc closes.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") finish();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish, next, back]);

  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true });
  }, [step.id]);

  // Track card dimensions cleanly when text changes.
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return undefined;
    const update = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setCard((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    update();
    const watch = new ResizeObserver(update);
    watch.observe(el);
    return () => watch.disconnect();
  }, [step.id]);

  const pos = placeCard(rect, card, view);
  const cardX = Math.round(pos.left);
  const cardY = Math.round(pos.top);
  const spotX = rect ? Math.max(2, rect.x - TOUR_PAD) : 0;
  const spotY = rect ? Math.max(2, rect.y - TOUR_PAD) : 0;
  const spotW = rect ? Math.min(view.w - spotX - 2, rect.w + TOUR_PAD * 2) : 0;
  const spotH = rect ? rect.h + TOUR_PAD * 2 : 0;

  return (
    <div className={`tour${scrolling ? " is-scrolling" : ""}`}>
      <svg className="tour-backdrop" width="100%" height="100%" aria-hidden="true">
        <defs>
          <mask id={maskId}>
            <rect width="100%" height="100%" fill="#fff" />
            {rect && (
              <rect
                className="tour-cutout"
                x={spotX}
                y={spotY}
                width={spotW}
                height={spotH}
                rx={16}
                ry={16}
                fill="#000"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(11, 18, 32, 0.52)" mask={`url(#${maskId})`} />
      </svg>

      {rect && (
        <div
          className="tour-spot"
          style={{
            transform: `translate3d(${spotX}px, ${spotY}px, 0)`,
            width: spotW,
            height: spotH,
          }}
        />
      )}

      <section
        ref={cardRef}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={{ transform: `translate3d(${cardX}px, ${cardY}px, 0)` }}
      >
        <header>
          <span className="tour-count">Step {index + 1} of {TOUR_STEPS.length}</span>
          <button type="button" className="tour-x" onClick={finish} aria-label="Close tour"><Icon name="x" /></button>
        </header>
        <div className="tour-bar" aria-hidden="true"><span style={{ width: `${((index + 1) / TOUR_STEPS.length) * 100}%` }} /></div>

        <h3 id={titleId}>{step.title}</h3>
        <p>{step.body}</p>

        <footer>
          {index < LAST ? <button type="button" className="btn ghost sm" onClick={finish}>Skip</button> : <span />}
          <div className="tour-nav">
            {index > 0 && <button type="button" className="btn soft sm" onClick={back}><Icon name="chevronLeft" />Back</button>}
            <button type="button" className="btn primary sm" onClick={next}>
              {index >= LAST ? "Done" : "Next"}{index < LAST && <Icon name="chevronRight" />}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
