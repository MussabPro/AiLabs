import { useState } from 'react';
import type { StudentRecord } from '../../types/models';

interface ComponentChartProps {
  student: StudentRecord;
}

interface BarEntry {
  code: string;
  label: string;
  obtained: number;
  max: number;
  weight: number;
  weightedEarned: number;
}

export function ComponentChart({ student }: ComponentChartProps) {
  const [activeCode, setActiveCode] = useState<string | null>(null);
  const sc = student.scores;

  const items: BarEntry[] = [
    { code: 'T01', label: 'Task 01', obtained: sc.task_01.obtained ?? 0, max: sc.task_01.max, weight: sc.task_01.weight },
    { code: 'T02A', label: 'Task 02A', obtained: sc.task_02a.obtained ?? 0, max: sc.task_02a.max, weight: sc.task_02a.weight },
    { code: 'T02B', label: 'Task 02B', obtained: sc.task_02b.obtained ?? 0, max: sc.task_02b.max, weight: sc.task_02b.weight },
    { code: 'T03', label: 'Task 03', obtained: sc.task_03.obtained ?? 0, max: sc.task_03.max, weight: sc.task_03.weight },
    { code: 'P', label: 'Presentation', obtained: sc.presentation.obtained ?? 0, max: sc.presentation.max, weight: sc.presentation.weight },
  ].map((it) => ({
    ...it,
    weightedEarned: it.max > 0 ? (it.obtained / it.max) * it.weight : 0,
  }));

  const active = items.find((i) => i.code === activeCode) ?? null;

  return (
    <figure className="chart-figure" style={{ margin: 0 }}>
      <div className="chart-header-line">
        <span className="chart-caption">Component performance (hover or focus a bar for details)</span>
        <span className="chart-readout tabular" aria-live="polite">
          {active
            ? `${active.code}: ${active.obtained} / ${active.max} marks · weight ${active.weight} (${active.weightedEarned.toFixed(2)} / ${active.weight.toFixed(2)})`
            : `Weighted sum: ${items.reduce((a, b) => a + b.weightedEarned, 0).toFixed(2)} / 10`}
        </span>
      </div>

      <div className="comp-bars">
        {items.map((it) => {
          const pct = it.max > 0 ? Math.min(100, Math.max(0, (it.obtained / it.max) * 100)) : 0;
          const isHovered = activeCode === it.code;
          return (
            <button
              key={it.code}
              type="button"
              className={`comp-bar-row ${isHovered ? 'comp-bar-row--active' : ''}`}
              onMouseEnter={() => setActiveCode(it.code)}
              onMouseLeave={() => setActiveCode(null)}
              onFocus={() => setActiveCode(it.code)}
              onBlur={() => setActiveCode(null)}
              aria-label={`${it.label} (${it.code}): ${it.obtained} out of ${it.max}, weight ${it.weight}`}
            >
              <span className="comp-bar-code">{it.code}</span>
              <span className="comp-bar-track">
                <span className="comp-bar-fill" style={{ width: `${pct}%` }} />
              </span>
              <span className="comp-bar-val tabular">
                {it.obtained} / {it.max}
              </span>
            </button>
          );
        })}
      </div>
    </figure>
  );
}
