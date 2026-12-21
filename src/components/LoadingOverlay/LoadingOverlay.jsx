import "./LoadingOverlay.scss";

/** A Chromium-style loader (three tonal wedges around a ring and a pulsing core) centred over a blurred page. Put it after the content that should sit behind the blur. */
export default function LoadingOverlay({ label = "Loading" }) {
  return (
    <div className="loading-overlay" role="status" aria-live="polite">
      <span className="loading-chromium" aria-hidden="true">
        <i />
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
