import { useMemo } from 'react';
import { highlightLine } from '../../lib/syntax';

interface CodeViewerProps {
  source: string;
}

export function CodeViewer({ source }: CodeViewerProps) {
  const lines = useMemo(() => source.split(/\r?\n/), [source]);

  return (
    <div style={{ padding: '12px 0' }}>
      <table className="code-table">
        <tbody>
          {lines.map((line, idx) => (
            <tr key={idx}>
              <td className="code-ln tabular">{idx + 1}</td>
              <td className="code-src">{highlightLine(line)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
