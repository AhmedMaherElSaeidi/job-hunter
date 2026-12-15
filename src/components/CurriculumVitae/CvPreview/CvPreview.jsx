import { useEffect, useRef, useState } from 'react';
import { buildCvBlob } from '../../../services/cvPdfService';
import './CvPreview.scss';

const DEBOUNCE_MS = 700;

/** Live PDF preview: re-renders the real PDF shortly after the user stops typing. */
export default function CvPreview({ cv }) {
  const [src, setSrc] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlRef = useRef('');

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const blob = await buildCvBlob(cv);
        if (cancelled) return;
        const next = URL.createObjectURL(blob);
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = next;
        setSrc(next);
        setError('');
      } catch (err) {
        console.error(err);
        if (!cancelled) setError('Could not render the preview.');
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cv]);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  return (
    <div className="cv-preview">
      <div className="cv-preview__status" aria-live="polite">
        {error || (busy ? 'Updating preview…' : 'Preview')}
      </div>
      {src ? (
        <iframe className="cv-preview__frame" title="CV preview" src={`${src}#view=FitH`} />
      ) : (
        <div className="cv-preview__empty">Generating preview…</div>
      )}
    </div>
  );
}
