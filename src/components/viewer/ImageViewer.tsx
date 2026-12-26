import { useState } from 'react';
import { Icon } from '../ui/Icon';

interface ImageViewerProps {
  src: string;
  alt: string;
}

export function ImageViewer({ src, alt }: ImageViewerProps) {
  const [fit, setFit] = useState(true);
  const [zoom, setZoom] = useState(1.0);

  return (
    <div className="doc-viewer">
      <div className="doc-subbar">
        <div className="doc-subbar-group">
          <button
            type="button"
            className="btn btn--icon"
            style={{ width: 28, minHeight: 28 }}
            aria-label="Zoom out"
            onClick={() => {
              setFit(false);
              setZoom((z) => Math.max(0.25, Math.round((z - 0.25) * 100) / 100));
            }}
          >
            <Icon name="zoom-out" size={14} />
          </button>
          <button
            type="button"
            className="btn"
            style={{ minHeight: 28, padding: '0 8px' }}
            aria-pressed={fit}
            onClick={() => {
              if (fit) {
                setFit(false);
                setZoom(1.0);
              } else {
                setFit(true);
              }
            }}
          >
            {fit ? 'Fit' : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            className="btn btn--icon"
            style={{ width: 28, minHeight: 28 }}
            aria-label="Zoom in"
            onClick={() => {
              setFit(false);
              setZoom((z) => Math.min(3.0, Math.round((z + 0.25) * 100) / 100));
            }}
          >
            <Icon name="zoom-in" size={14} />
          </button>
        </div>
      </div>

      <div className="doc-canvas-stage">
        <img
          src={encodeURI(src)}
          alt={alt}
          style={
            fit
              ? { maxWidth: '100%', maxHeight: 'calc(100dvh - 160px)', objectFit: 'contain' }
              : { transform: `scale(${zoom})`, transformOrigin: 'top center' }
          }
          className="doc-image"
        />
      </div>
    </div>
  );
}
