import "./LoadingOverlay.scss";

/** A spinner centred over a blurred page. Put it after the content that should sit behind the blur. */
export default function LoadingOverlay({ label = "Loading" }) {
  return (
    <div className="loading-overlay" role="status" aria-live="polite">
      <span className="loading-spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
