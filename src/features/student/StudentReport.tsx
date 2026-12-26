import { ComponentChart } from '../../components/charts/ComponentChart';
import { FormulaBlock } from '../../components/ui/FormulaBlock';
import { FormulaKey } from '../../components/ui/FormulaKey';
import { Icon } from '../../components/ui/Icon';
import { exportStudentCsv } from '../../lib/csv';
import type { FormulaConfig, ReviewItem, StudentCheck, StudentRecord } from '../../types/models';

interface StudentReportProps {
  student: StudentRecord;
  formula: FormulaConfig;
  reviewFlags?: ReviewItem[];
  showExport?: boolean;
}

const TASK_GROUPS: Array<{ key: string; title: string }> = [
  { key: 'Task 01', title: 'Task 01 — GitHub Profile' },
  { key: 'Task 02A', title: 'Task 02A — Group & Repository' },
  { key: 'Task 02B', title: 'Task 02B — Setup & Branch' },
  { key: 'Task 03', title: 'Task 03 — Project Proposal' },
];

function formatCheckMark(check: StudentCheck): { passed: boolean; isPenalty: boolean; markText: string } {
  const isPenalty = check.id.endsWith('_LATE_POLICY');
  if (isPenalty) {
    return { passed: false, isPenalty: true, markText: '× 0.5' };
  }
  const num = typeof check.result === 'number' ? check.result : Number(check.result);
  const passed = !Number.isNaN(num) && num > 0;
  return {
    passed,
    isPenalty: false,
    markText: Number.isNaN(num) ? String(check.result) : `${num} / 1`,
  };
}

export function StudentReport({
  student,
  formula,
  reviewFlags = [],
  showExport = false,
}: StudentReportProps) {
  const presScore = student.scores.presentation.obtained ?? 0;
  const presMax = student.scores.presentation.max;
  const presCheck = student.checks.find((c) => c.task === 'Presentation');

  return (
    <div className="report-stack">
      {/* 1. Student name, roll number, section, and final mark out of 10 */}
      <section className="panel" aria-label="Student summary">
        <div className="report-summary-grid">
          <div>
            <h2 className="report-name">{student.name}</h2>
            <div className="report-meta tabular">
              <span className="meta-item">{student.roll}</span>
              <span className="meta-item">Section {student.section}</span>
              {student.repo_name && <span className="meta-item">{student.repo_name}</span>}
            </div>
          </div>

          <div className="report-final-box">
            {showExport && (
              <button
                type="button"
                className="btn"
                onClick={() => exportStudentCsv(student)}
              >
                <Icon name="download" size={14} />
                <span>Export CSV</span>
              </button>
            )}
            <div className="report-final-figure">
              <span className="report-final-label">Final Mark</span>
              <span className="report-final-value tabular">
                {student.final_total_10.toFixed(2)} <span className="report-final-denom">/ 10</span>
              </span>
            </div>
          </div>
        </div>

        {(student.plagiarism || reviewFlags.length > 0) && (
          <div className="report-flags">
            {student.plagiarism && (
              <div className="flag-row">
                <Icon name="alert" size={14} />
                <span>Plagiarism flag recorded on Task 02B.</span>
              </div>
            )}
            {reviewFlags.map((rf, idx) => (
              <div key={idx} className="flag-row">
                <Icon name="alert" size={14} />
                <span>{`${rf.Area}: ${rf.Issue} (${rf.Details})`}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Weighting formula (KaTeX) + substituted student numbers */}
      <section className="panel" aria-labelledby="heading-formula">
        <div className="panel-header">
          <h3 id="heading-formula" className="panel-title">Weighting Formula</h3>
        </div>
        <div className="panel-body">
          <FormulaBlock formula={formula} student={student} />
        </div>
      </section>

      {/* 3. Short key: T01, T02A, T02B, T03, P, maximum marks and weights */}
      <section className="panel" aria-labelledby="heading-key">
        <div className="panel-header">
          <h3 id="heading-key" className="panel-title">Component Key</h3>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          <FormulaKey formula={formula} />
        </div>
      </section>

      {/* 4. Component chart */}
      <section className="panel" aria-labelledby="heading-chart">
        <div className="panel-header">
          <h3 id="heading-chart" className="panel-title">Component Breakdown</h3>
        </div>
        <div className="panel-body">
          <ComponentChart student={student} />
        </div>
      </section>

      {/* 5. Every individual check for every task */}
      <section className="panel" aria-labelledby="heading-checks">
        <div className="panel-header">
          <h3 id="heading-checks" className="panel-title">Task Checks</h3>
        </div>
        <div className="checks-groups">
          {TASK_GROUPS.map((grp) => {
            const checks = student.checks.filter((c) => c.task === grp.key);
            const scoreEntry =
              grp.key === 'Task 01'
                ? student.scores.task_01
                : grp.key === 'Task 02A'
                  ? student.scores.task_02a
                  : grp.key === 'Task 02B'
                    ? student.scores.task_02b
                    : student.scores.task_03;

            return (
              <div key={grp.key} className="task-group-block">
                <div className="task-group-header">
                  <h4 className="task-group-title">{grp.title}</h4>
                  <span className="tabular task-group-total">
                    {scoreEntry.obtained ?? 0} / {scoreEntry.max}
                  </span>
                </div>

                <div className="table-region" style={{ border: 'none', borderRadius: 0 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col" style={{ width: '36%' }}>Check</th>
                        <th scope="col" style={{ width: '14%' }}>Status</th>
                        <th scope="col" className="col-num" style={{ width: '12%' }}>Marks</th>
                        <th scope="col">Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {checks.map((c) => {
                        const info = formatCheckMark(c);
                        return (
                          <tr key={c.id}>
                            <th scope="row">{c.label || c.id}</th>
                            <td>
                              <span
                                className={`status-tag ${
                                  info.passed
                                    ? 'status-tag--strong'
                                    : info.isPenalty
                                      ? 'status-tag--dashed'
                                      : ''
                                }`}
                              >
                                <Icon
                                  name={info.passed ? 'check' : info.isPenalty ? 'minus' : 'x'}
                                  size={12}
                                />
                                <span>{info.passed ? 'Pass' : info.isPenalty ? 'Late' : 'Fail'}</span>
                              </span>
                            </td>
                            <td className="col-num tabular">{info.markText}</td>
                            <td>{c.reason}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Presentation marks and notes */}
      <section className="panel" aria-labelledby="heading-presentation">
        <div className="panel-header">
          <h3 id="heading-presentation" className="panel-title">Presentation</h3>
          <span className="tabular" style={{ fontWeight: 600 }}>
            {presScore} / {presMax}
          </span>
        </div>
        <div className="panel-body">
          {presCheck?.evidence && presCheck.code === 'PRES_RECORDED' && (
            <p className="pres-subscores tabular">{presCheck.evidence}</p>
          )}
          <p className="pres-notes">{student.presentation_note || 'No presentation note recorded.'}</p>
        </div>
      </section>
    </div>
  );
}
