import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Icon } from '../ui/Icon';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfViewerProps {
  src: string;
  isSlideDeck?: boolean;
  maxFitWidth?: number;
}

export function PdfViewer({ src, isSlideDeck = false, maxFitWidth }: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState<number>(1.0);
  const [fitWidth, setFitWidth] = useState(true);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? el.clientWidth;
      setContainerWidth(Math.round(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setPdfDoc(null);
    setPageNum(1);
    setNumPages(0);

    const task = pdfjsLib.getDocument(encodeURI(src));
    task.promise
      .then((doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load document.');
      });

    return () => {
      cancelled = true;
      task.destroy();
    };
  }, [src]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || !containerRef.current) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    pdfDoc.getPage(pageNum).then((page) => {
      if (cancelled || !canvasRef.current || !containerRef.current) return;
      const baseVp = page.getViewport({ scale: 1 });
      const rawAvailW = Math.max(240, (containerWidth || containerRef.current.clientWidth) - 48);
      const availW = maxFitWidth ? Math.min(rawAvailW, maxFitWidth) : rawAvailW;
      const targetScale = fitWidth ? Math.min(2.0, availW / baseVp.width) : zoom;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = page.getViewport({ scale: targetScale * dpr });

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      canvas.style.width = `${Math.floor(vp.width / dpr)}px`;
      canvas.style.height = `${Math.floor(vp.height / dpr)}px`;

      renderTask = page.render({ canvasContext: ctx, viewport: vp });
      renderTask.promise.catch(() => {});
    });

    return () => {
      cancelled = true;
      if (renderTask) renderTask.cancel();
    };
  }, [pdfDoc, pageNum, zoom, fitWidth, containerWidth, maxFitWidth]);

  if (error) {
    return <p className="viewer-state-msg">{error}</p>;
  }

  return (
    <div className="doc-viewer">
      <div className="doc-subbar">
        <div className="doc-subbar-group">
          <button
            type="button"
            className="btn btn--icon"
            style={{ width: 28, minHeight: 28 }}
            aria-label={isSlideDeck ? 'Previous slide' : 'Previous page'}
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
          >
            <Icon name="arrow-left" size={14} />
          </button>
          <span className="tabular doc-page-indicator">
            {numPages > 0 ? `${pageNum} / ${numPages}` : 'Loading…'}
          </span>
          <button
            type="button"
            className="btn btn--icon"
            style={{ width: 28, minHeight: 28 }}
            aria-label={isSlideDeck ? 'Next slide' : 'Next page'}
            disabled={numPages === 0 || pageNum >= numPages}
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
          >
            <Icon name="arrow-right" size={14} />
          </button>
        </div>

        <div className="doc-subbar-group">
          <button
            type="button"
            className="btn btn--icon"
            style={{ width: 28, minHeight: 28 }}
            aria-label="Zoom out"
            onClick={() => {
              setFitWidth(false);
              setZoom((z) => Math.max(0.5, Math.round((z - 0.2) * 10) / 10));
            }}
          >
            <Icon name="zoom-out" size={14} />
          </button>
          <button
            type="button"
            className="btn"
            style={{ minHeight: 28, padding: '0 8px' }}
            aria-pressed={fitWidth}
            onClick={() => {
              if (fitWidth) {
                setFitWidth(false);
                setZoom(1.0);
              } else {
                setFitWidth(true);
              }
            }}
          >
            {fitWidth ? 'Fit' : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            className="btn btn--icon"
            style={{ width: 28, minHeight: 28 }}
            aria-label="Zoom in"
            onClick={() => {
              setFitWidth(false);
              setZoom((z) => Math.min(2.5, Math.round((z + 0.2) * 10) / 10));
            }}
          >
            <Icon name="zoom-in" size={14} />
          </button>
        </div>
      </div>

      <div ref={containerRef} className="doc-canvas-stage">
        <canvas ref={canvasRef} className="doc-canvas" />
      </div>
    </div>
  );
}
