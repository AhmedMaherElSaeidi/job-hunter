import { useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Icon from "../Icon/Icon";
import { TOUR_STEPS } from "../../constants/tourSteps";
import { useTourStore } from "../../hooks/useTourStore";
import { placeCard, TOUR_PAD } from "../../utils/tourPlacement";
import "./HelpTour.scss";

const LAST = TOUR_STEPS.length - 1;
const GIVE_UP_MS = 1500; // a target that is still missing after this long (e.g. no CV yet) is skipped: the card is centred
const WATCH_MS = 150; // how often the highlight re-reads the target's position (page changes, drawer sliding in, scrolling)

const toRect = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};
const sameRect = (a, b) => a === b || (a && b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h);

/** The guided tour: dims the page, highlights one part of it and explains it. Started from the ? button in the settings menu. */
export default function HelpTour({ openMenu, closeMenu }) {
  const open = useTourStore((s) => s.open);
  return open ? <Tour openMenu={openMenu} closeMenu={closeMenu} /> : null;
}

function Tour({ openMenu, closeMenu }) {
  const index = useTourStore((s) => s.step);
  const { go, stop } = useTourStore.getState();
  const step = TOUR_STEPS[index];
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const titleId = useId();
  const cardRef = useRef(null);
  const from = useRef(pathname); // the page the tour was started on, restored when it ends

  const [found, setFound] = useState({ id: "", rect: null }); // where the target of step `id` is; rect null = not on this page
  const [card, setCard] = useState({ w: 360, h: 240 });
  const [view, setView] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));

  const rect = step.target && found.id === step.id ? found.rect : null;

  const finish = () => {
    closeMenu();
    if (from.current !== pathname) navigate(from.current);
    stop();
  };
  const next = () => (index >= LAST ? finish() : go(index + 1));
  const back = () => index > 0 && go(index - 1);

  // Go to the step's page, open or close the settings menu, then keep the highlight on the target.
  useEffect(() => {
    if (pathname !== step.route) navigate(step.route);
    if (step.drawer) openMenu(); else closeMenu();
    if (!step.target) return undefined;

    const started = Date.now();
    let scrolled = false;
    const look = () => {
      const el = document.querySelector(step.target);
      if (!el) {
        if (Date.now() - started > GIVE_UP_MS) setFound((f) => (f.id === step.id && !f.rect ? f : { id: step.id, rect: null }));
        return;
      }
      if (!scrolled) {
        scrolled = true;
        el.scrollIntoView({ block: "center", inline: "nearest" });
      }
      const next = toRect(el);
      setFound((f) => (f.id === step.id && sameRect(f.rect, next) ? f : { id: step.id, rect: next }));
    };
    const timer = setInterval(look, WATCH_MS);
    return () => clearInterval(timer);
  }, [step, pathname, navigate, openMenu, closeMenu]);

  // Keyboard: arrows move, Esc leaves. Focus moves to the card so screen readers read the new step.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") finish();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => { cardRef.current?.focus({ preventScroll: true }); }, [step.id]);

  // Keep the card's size and the screen size up to date for placing it.
  useEffect(() => {
    const el = cardRef.current;
    const onResize = () => setView({ w: window.innerWidth, h: window.innerHeight });
    const watch = new ResizeObserver(() => setCard({ w: el.offsetWidth, h: el.offsetHeight }));
    watch.observe(el);
    window.addEventListener("resize", onResize);
    return () => { watch.disconnect(); window.removeEventListener("resize", onResize); };
  }, []);

  const pos = placeCard(rect, card, view);

  return (
    <div className="tour">
      {rect ? (
        <div
          className="tour-spot"
          style={{ left: rect.x - TOUR_PAD, top: rect.y - TOUR_PAD, width: rect.w + TOUR_PAD * 2, height: rect.h + TOUR_PAD * 2 }}
        />
      ) : (
        <div className="tour-dim" />
      )}

      <section ref={cardRef} className="tour-card" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} style={pos}>
        <header>
          <span className="tour-count">Step {index + 1} of {TOUR_STEPS.length}</span>
          <button type="button" className="tour-x" onClick={finish} aria-label="Close tour"><Icon name="x" /></button>
        </header>
        <div className="tour-bar" aria-hidden="true"><span style={{ width: `${((index + 1) / TOUR_STEPS.length) * 100}%` }} /></div>

        <h3 id={titleId}>{step.title}</h3>
        <p>{step.body}</p>
        {step.tips && (
          <ul className="tour-tips">
            {step.tips.map((t) => <li key={t}><Icon name="check" />{t}</li>)}
          </ul>
        )}

        <footer>
          {index < LAST ? <button type="button" className="btn ghost sm" onClick={finish}>Skip tour</button> : <span />}
          <div className="tour-nav">
            {index > 0 && <button type="button" className="btn soft sm" onClick={back}><Icon name="chevronLeft" />Back</button>}
            <button type="button" className="btn primary sm" onClick={next}>
              {index >= LAST ? "Finish" : "Next"}{index < LAST && <Icon name="chevronRight" />}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
