import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { useMemo } from 'react';
import { highlightLine } from '../../lib/syntax';

interface NotebookCell {
  cell_type: 'markdown' | 'code' | 'raw';
  execution_count?: number | null;
  source?: string[] | string;
  outputs?: Array<{
    output_type?: string;
    text?: string[] | string;
    data?: Record<string, string[] | string>;
    ename?: string;
    evalue?: string;
  }>;
}

interface NotebookDoc {
  cells?: NotebookCell[];
}

function joinLines(val: string[] | string | undefined): string {
  if (!val) return '';
  return Array.isArray(val) ? val.join('') : String(val);
}

interface NotebookViewerProps {
  rawJson: string;
}

export function NotebookViewer({ rawJson }: NotebookViewerProps) {
  const cells = useMemo<NotebookCell[] | null>(() => {
    try {
      const parsed = JSON.parse(rawJson) as NotebookDoc;
      return Array.isArray(parsed.cells) ? parsed.cells : [];
    } catch {
      return null;
    }
  }, [rawJson]);

  if (!cells) {
    return <p className="viewer-state-msg">Invalid notebook JSON.</p>;
  }

  return (
    <div className="nb-container">
      {cells.map((cell, idx) => {
        const src = joinLines(cell.source);
        if (cell.cell_type === 'markdown') {
          const html = DOMPurify.sanitize(marked.parse(src, { async: false }) as string);
          return (
            <div
              key={idx}
              className="nb-md prose"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        const lines = src.split(/\r?\n/);
        const outputs = cell.outputs ?? [];

        return (
          <div key={idx} className="nb-code-block">
            <div className="nb-cell-row">
              <div className="nb-prompt tabular">
                [{cell.execution_count ?? ' '}]
              </div>
              <div className="nb-code-box">
                <table className="code-table">
                  <tbody>
                    {lines.map((line, lIdx) => (
                      <tr key={lIdx}>
                        <td className="code-ln tabular">{lIdx + 1}</td>
                        <td className="code-src">{highlightLine(line)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {outputs.length > 0 && (
              <div className="nb-cell-row nb-output-row">
                <div className="nb-prompt" />
                <div className="nb-output-box">
                  {outputs.map((out, oIdx) => {
                    const imgPng = out.data?.['image/png'];
                    const imgJpg = out.data?.['image/jpeg'];
                    const htmlData = out.data?.['text/html'];
                    const plainData = out.data?.['text/plain'] ?? out.text;

                    if (imgPng) {
                      const b64 = joinLines(imgPng).trim();
                      return (
                        <img
                          key={oIdx}
                          src={`data:image/png;base64,${b64}`}
                          alt={`Cell ${idx + 1} output plot`}
                          className="nb-output-img"
                        />
                      );
                    }
                    if (imgJpg) {
                      const b64 = joinLines(imgJpg).trim();
                      return (
                        <img
                          key={oIdx}
                          src={`data:image/jpeg;base64,${b64}`}
                          alt={`Cell ${idx + 1} output image`}
                          className="nb-output-img"
                        />
                      );
                    }
                    if (htmlData) {
                      const cleanHtml = DOMPurify.sanitize(joinLines(htmlData));
                      return (
                        <div
                          key={oIdx}
                          className="nb-output-html"
                          dangerouslySetInnerHTML={{ __html: cleanHtml }}
                        />
                      );
                    }
                    if (plainData) {
                      return (
                        <pre key={oIdx} className="nb-output-pre">
                          {joinLines(plainData)}
                        </pre>
                      );
                    }
                    if (out.ename) {
                      return (
                        <pre key={oIdx} className="nb-output-pre">
                          {`${out.ename}: ${out.evalue ?? ''}`}
                        </pre>
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
