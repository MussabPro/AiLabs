import { useEffect, useState } from 'react';
import type { CatalogFileNode } from '../../types/models';
import { fileIconForExt, Icon } from '../ui/Icon';
import { CodeViewer } from './CodeViewer';
import { CsvViewer } from './CsvViewer';
import { ImageViewer } from './ImageViewer';
import { MarkdownViewer } from './MarkdownViewer';
import { NotebookViewer } from './NotebookViewer';
import { PdfViewer } from './PdfViewer';

interface WorkspaceViewerProps {
  file: CatalogFileNode | null;
  explorerCollapsed: boolean;
  onExpandExplorer: () => void;
  onOpenMobileDrawer: () => void;
  onOpenRelativePath: (path: string) => void;
}

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

export function WorkspaceViewer({
  file,
  explorerCollapsed,
  onExpandExplorer,
  onOpenMobileDrawer,
  onOpenRelativePath,
}: WorkspaceViewerProps) {
  const [textContent, setTextContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsTextFetch =
    file !== null &&
    file.ext !== '.pdf' &&
    file.ext !== '.pptx' &&
    !IMAGE_EXTS.has(file.ext);

  useEffect(() => {
    if (!file || !needsTextFetch) {
      setTextContent('');
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(encodeURI(file.path))
      .then((res) => {
        if (!res.ok) throw new Error('HTTP error');
        return res.text();
      })
      .then((txt) => {
        if (!cancelled) {
          setTextContent(txt);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load file.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [file, needsTextFetch]);

  return (
    <section className="viewer-pane" aria-label="Document viewer">
      <div className="viewer-tabbar">
        <div style={{ display: 'flex', alignItems: 'center', height: '100%', minWidth: 0 }}>
          <button
            type="button"
            className="btn btn--ghost btn--icon mobile-only"
            style={{ width: 32, minHeight: 32, marginLeft: 4 }}
            aria-label="Open file explorer"
            onClick={onOpenMobileDrawer}
          >
            <Icon name="menu" size={15} />
          </button>

          {explorerCollapsed && (
            <button
              type="button"
              className="btn btn--ghost btn--icon desktop-only"
              style={{ width: 32, minHeight: 32, marginLeft: 4 }}
              aria-label="Show explorer"
              onClick={onExpandExplorer}
            >
              <Icon name="sidebar" size={15} />
            </button>
          )}

          {file && (
            <div className="viewer-tab">
              <Icon name={fileIconForExt(file.ext)} size={14} />
              <span className="viewer-tab-name">{file.name}</span>
            </div>
          )}
        </div>

        <div className="viewer-controls">
          {file && (
            <a
              href={encodeURI(file.path)}
              download={file.name}
              className="btn"
              style={{ minHeight: 26, padding: '0 10px' }}
              aria-label={`Download ${file.name}`}
            >
              <Icon name="download" size={13} />
              <span>{file.ext === '.pptx' ? 'Original PPTX' : 'Download'}</span>
            </a>
          )}
        </div>
      </div>

      <div className="viewer-scroll">
        {!file && (
          <div className="empty-workspace">
            <p>Select a file from the explorer.</p>
          </div>
        )}

        {file && file.ext === '.pdf' && <PdfViewer src={file.path} />}

        {file && file.ext === '.pptx' && file.pdfPath && (
          <PdfViewer src={file.pdfPath} isSlideDeck />
        )}

        {file && IMAGE_EXTS.has(file.ext) && (
          <ImageViewer src={file.path} alt="Course illustration" />
        )}

        {file && needsTextFetch && loading && (
          <p className="viewer-state-msg">Loading…</p>
        )}

        {file && needsTextFetch && error && (
          <p className="viewer-state-msg">{error}</p>
        )}

        {file && needsTextFetch && !loading && !error && (
          <>
            {file.ext === '.md' && (
              <MarkdownViewer
                markdown={textContent}
                basePath={file.path}
                onOpenRelativePath={onOpenRelativePath}
              />
            )}
            {file.ext === '.ipynb' && <NotebookViewer rawJson={textContent} />}
            {file.ext === '.csv' && <CsvViewer rawCsv={textContent} />}
            {file.ext !== '.md' && file.ext !== '.ipynb' && file.ext !== '.csv' && (
              <CodeViewer source={textContent} />
            )}
          </>
        )}
      </div>
    </section>
  );
}
