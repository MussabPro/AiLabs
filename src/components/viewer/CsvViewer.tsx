import { useMemo } from 'react';
import { parseCsv } from '../../lib/csv';

interface CsvViewerProps {
  rawCsv: string;
}

export function CsvViewer({ rawCsv }: CsvViewerProps) {
  const rows = useMemo(() => parseCsv(rawCsv), [rawCsv]);

  if (rows.length === 0) {
    return <p className="viewer-state-msg">Empty CSV file.</p>;
  }

  const header = rows[0];
  const body = rows.slice(1, 300);

  return (
    <div style={{ padding: 'var(--space-4)' }}>
      <div className="table-region" tabIndex={0} role="region" aria-label="CSV table preview">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col" className="col-num">#</th>
              {header.map((col, idx) => (
                <th key={idx} scope="col">
                  {col || `Column ${idx + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((r, rIdx) => (
              <tr key={rIdx}>
                <th scope="row" className="col-num">{rIdx + 1}</th>
                {header.map((_, cIdx) => (
                  <td key={cIdx}>{r[cIdx] ?? ''}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
