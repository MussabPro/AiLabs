import type { StudentRecord } from '../../types/models';

interface DistributionChartProps {
  students: StudentRecord[];
  average: number;
}

const BINS = [
  { label: '0–1.75', min: 0, max: 2 },
  { label: '2–3.75', min: 2, max: 4 },
  { label: '4–5.75', min: 4, max: 6 },
  { label: '6–7.75', min: 6, max: 8 },
  { label: '8–10', min: 8, max: 10.01 },
];

export function MarkDistributionChart({ students, average }: DistributionChartProps) {
  const counts = BINS.map((b) =>
    students.filter((s) => s.final_total_10 >= b.min && s.final_total_10 < b.max).length,
  );
  const maxCount = Math.max(1, ...counts);
  const avgPct = Math.min(100, Math.max(0, (average / 10) * 100));

  return (
    <figure className="chart-figure" style={{ margin: 0 }}>
      <div className="vchart-stage">
        <div
          className="vchart-avg-line"
          style={{ left: `${avgPct}%` }}
          title={`Average: ${average.toFixed(2)} / 10`}
        >
          <span className="vchart-avg-tag tabular">Avg {average.toFixed(2)}</span>
        </div>

        <div className="vchart-columns">
          {BINS.map((b, idx) => {
            const c = counts[idx];
            const hPct = (c / maxCount) * 100;
            return (
              <div key={b.label} className="vchart-col">
                <span className="vchart-count tabular">{c}</span>
                <div className="vchart-track">
                  <div className="vchart-bar" style={{ height: `${hPct}%` }} />
                </div>
                <span className="vchart-label tabular">{b.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </figure>
  );
}

interface ComponentAverageChartProps {
  students: StudentRecord[];
}

export function ComponentAverageChart({ students }: ComponentAverageChartProps) {
  const n = Math.max(1, students.length);
  const defs = [
    { code: 'T01', fn: (s: StudentRecord) => ((s.scores.task_01.obtained ?? 0) / s.scores.task_01.max) * 100 },
    { code: 'T02A', fn: (s: StudentRecord) => ((s.scores.task_02a.obtained ?? 0) / s.scores.task_02a.max) * 100 },
    { code: 'T02B', fn: (s: StudentRecord) => ((s.scores.task_02b.obtained ?? 0) / s.scores.task_02b.max) * 100 },
    { code: 'T03', fn: (s: StudentRecord) => ((s.scores.task_03.obtained ?? 0) / s.scores.task_03.max) * 100 },
    { code: 'P', fn: (s: StudentRecord) => ((s.scores.presentation.obtained ?? 0) / s.scores.presentation.max) * 100 },
  ];

  return (
    <figure className="chart-figure" style={{ margin: 0 }}>
      <div className="comp-bars">
        {defs.map((d) => {
          const avg = students.reduce((acc, s) => acc + d.fn(s), 0) / n;
          return (
            <div key={d.code} className="comp-bar-row comp-bar-row--static">
              <span className="comp-bar-code">{d.code}</span>
              <span className="comp-bar-track">
                <span className="comp-bar-fill" style={{ width: `${Math.min(100, Math.max(0, avg))}%` }} />
              </span>
              <span className="comp-bar-val tabular">{avg.toFixed(1)}%</span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
