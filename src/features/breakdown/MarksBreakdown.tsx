import { useEffect, useState } from 'react';
import { FormulaBlock } from '../../components/ui/FormulaBlock';
import { Icon } from '../../components/ui/Icon';
import { PdfViewer } from '../../components/viewer/PdfViewer';
import type { FormulaConfig, MarksBreakdownData } from '../../types/models';

interface MarksBreakdownProps {
  formula: FormulaConfig;
  onOpenCourseSpec: (path: string) => void;
}

const FALLBACK_BREAKDOWN: MarksBreakdownData = {
  semester: 'Fall 2026',
  sections: ['C', 'D'],
  timezone: 'PKT (UTC+05:00)',
  totalRawMarks: 28,
  totalWeight: 10,
  roundingStep: 0.25,
  policies: [
    'Sections C and D are evaluated, stored, and reported separately using identical component weights.',
    'Every coursework check in Tasks 01, 02A, 02B, and 03 is binary (Pass = 1, Fail = 0).',
    'Group assessments (Task 02A, Task 03, and Presentation) assign the group score equally to every registered member.',
    'Final weighted marks out of 10 are rounded to the nearest 0.25 step (.00, .25, .50, .75) with no uniform grace adjustment.',
  ],
  components: [
    {
      code: 'T01',
      name: 'Task 01: GitHub profile',
      scope: 'Individual',
      max: 2,
      weight: 1,
      deadline: '28 November 2026, 23:59 PKT',
      latePolicy: '0 marks after deadline',
      specPath: 'tasks/01-github-profile/README.md',
    },
    {
      code: 'T02A',
      name: 'Task 02A: Group & repository',
      scope: 'Group',
      max: 5,
      weight: 2,
      deadline: '3 December 2026, 23:59 PKT',
      latePolicy: '50% of marks scored',
      specPath: 'tasks/02-group-setup/README.md',
    },
    {
      code: 'T02B',
      name: 'Task 02B: Setup & branch',
      scope: 'Individual',
      max: 4,
      weight: 2,
      deadline: '3 December 2026, 23:59 PKT',
      latePolicy: '50% of marks scored (0 on plagiarism)',
      specPath: 'tasks/02-group-setup/README.md',
    },
    {
      code: 'T03',
      name: 'Task 03: Project proposal',
      scope: 'Group',
      max: 2,
      weight: 2,
      deadline: '13 December 2026, 23:59 PKT',
      latePolicy: '50% of marks scored',
      specPath: 'tasks/03-proposal/README.md',
    },
    {
      code: 'P',
      name: 'Presentation & demonstration',
      scope: 'Group',
      max: 15,
      weight: 3,
      deadline: 'Evaluated live in lab',
      latePolicy: 'Conducted live',
      specPath: 'data/marks-breakdown.pdf',
    },
  ],
  tasks: [],
  presentation: {
    code: 'P',
    title: 'Presentation & Demonstration',
    scope: 'Group',
    max: 15,
    weight: 3,
    pdfPath: 'data/marks-breakdown.pdf',
    sections: [
      {
        name: 'Presentation',
        marks: 5,
        summary: 'Problem statement, perceive-decide-act loop, PROPOSAL.md flowchart on main, original agent, commits from all members',
      },
      {
        name: 'Demo',
        marks: 5,
        summary: 'Starts from README command, completes end-to-end task, accurate output, handles empty and invalid input without crashing',
      },
      {
        name: 'Secrets',
        marks: 2,
        summary: '.env present, no hardcoded keys, .gitignore excludes .env, zero secrets or personal data in Git history or browser storage',
      },
      {
        name: 'requirements.txt',
        marks: 1,
        summary: 'requirements.txt exists and installs without errors',
      },
      {
        name: 'README',
        marks: 1,
        summary: 'Software runs by following only the repository README',
      },
      {
        name: 'Understanding',
        marks: 1,
        summary: 'Four individual viva questions (0.25 each) distributed across group members',
      },
    ],
  },
};

export function MarksBreakdown({ formula, onOpenCourseSpec }: MarksBreakdownProps) {
  const [data, setData] = useState<MarksBreakdownData>(FALLBACK_BREAKDOWN);

  useEffect(() => {
    fetch('data/marks-breakdown.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((loaded: MarksBreakdownData | null) => {
        if (loaded) setData(loaded);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="page-scroll">
      <div className="page-container">
        <div className="breakdown-stack">
          {/* 1. Formula & Course Grading Rules */}
          <section className="panel" aria-labelledby="mb-formula-heading">
            <div className="panel-header breakdown-header">
              <div>
                <h2 id="mb-formula-heading" className="panel-title">
                  Weighting Formula &amp; Grading Policy
                </h2>
              </div>
              <div className="breakdown-badges tabular">
                <span className="status-tag">
                  Sections {data.sections.join(' & ')}
                </span>
                <span className="status-tag">
                  {data.totalRawMarks} Raw → {data.totalWeight} Weighted
                </span>
                <span className="status-tag">
                  {data.roundingStep.toFixed(2)} Step Rounding
                </span>
              </div>
            </div>

            <div className="panel-body">
              <FormulaBlock formula={formula} />
              <ul className="breakdown-policy-list">
                {data.policies.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* 2. Component Overview Table */}
          <section className="panel" aria-labelledby="mb-overview-heading">
            <div className="panel-header">
              <h2 id="mb-overview-heading" className="panel-title">
                Assessment Components
              </h2>
              <span className="breakdown-subnote">{data.timezone}</span>
            </div>

            <div
              className="table-region"
              tabIndex={0}
              role="region"
              aria-labelledby="mb-overview-heading"
              style={{ border: 'none', borderRadius: 0 }}
            >
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Code</th>
                    <th scope="col">Component</th>
                    <th scope="col">Scope</th>
                    <th scope="col" className="col-num">Raw Max (M)</th>
                    <th scope="col" className="col-num">Weight (w)</th>
                    <th scope="col">Deadline</th>
                    <th scope="col">Late Policy</th>
                  </tr>
                </thead>
                <tbody>
                  {data.components.map((comp) => (
                    <tr key={comp.code}>
                      <th scope="row">{comp.code}</th>
                      <td>{comp.name}</td>
                      <td>
                        <span className="status-tag status-tag--muted">{comp.scope}</span>
                      </td>
                      <td className="col-num tabular">{comp.max}</td>
                      <td className="col-num tabular">{comp.weight}</td>
                      <td className="tabular">{comp.deadline}</td>
                      <td>{comp.latePolicy}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">Total</th>
                    <td colSpan={2}>Five components combined into final mark out of 10</td>
                    <td className="col-num tabular">{data.totalRawMarks}</td>
                    <td className="col-num tabular">{data.totalWeight}</td>
                    <td colSpan={2}>Rounded to nearest {data.roundingStep.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* 3. Binary Check Breakdown for Tasks 01, 02A, 02B, 03 */}
          {data.tasks.length > 0 && (
            <section className="panel" aria-labelledby="mb-tasks-heading">
              <div className="panel-header">
                <h2 id="mb-tasks-heading" className="panel-title">
                  Coursework Task Checks
                </h2>
                <span className="breakdown-subnote tabular">Binary checks · Pass = 1, Fail = 0</span>
              </div>

              <div className="checks-groups">
                {data.tasks.map((task) => (
                  <div key={task.code} className="task-group-block">
                    <div className="task-group-header task-group-header--wrap">
                      <div className="task-title-row">
                        <h3 className="task-group-title">{task.title}</h3>
                        <span className="status-tag status-tag--muted">{task.scope}</span>
                      </div>
                      <div className="task-header-actions">
                        <span className="tabular task-group-total">
                          {task.max} {task.max === 1 ? 'mark' : 'marks'} · Weight {task.weight} / {data.totalWeight}
                        </span>
                        <button
                          type="button"
                          className="btn"
                          style={{ minHeight: 26, padding: '0 8px', fontSize: 'var(--text-xs)' }}
                          onClick={() => onOpenCourseSpec(task.specPath)}
                        >
                          <Icon name="file-md" size={13} />
                          <span>Task Spec</span>
                        </button>
                      </div>
                    </div>

                    <div className="task-meta-strip tabular">
                      <span>Deadline: {task.deadline}</span>
                      <span>Late policy: {task.latePolicy}</span>
                    </div>

                    <div
                      className="table-region"
                      tabIndex={0}
                      role="region"
                      aria-label={`${task.title} checks`}
                      style={{ border: 'none', borderRadius: 0 }}
                    >
                      <table className="data-table check-spec-table">
                        <thead>
                          <tr>
                            <th scope="col" style={{ width: '32%' }}>Check</th>
                            <th scope="col">Verification Criteria</th>
                            <th scope="col" className="col-num" style={{ width: '10%' }}>Marks</th>
                          </tr>
                        </thead>
                        <tbody>
                          {task.checks.map((chk) => (
                            <tr key={chk.id}>
                              <th scope="row">{chk.label}</th>
                              <td>{chk.detail}</td>
                              <td className="col-num tabular">{chk.marks}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 4. Presentation & Demonstration Breakdown + Attached Marks_Breakdown.pdf */}
          <section className="panel" aria-labelledby="mb-pres-heading">
            <div className="panel-header breakdown-header">
              <div className="task-title-row">
                <h2 id="mb-pres-heading" className="panel-title">
                  {data.presentation.code} — {data.presentation.title}
                </h2>
                <span className="status-tag status-tag--muted">{data.presentation.scope}</span>
              </div>

              <div className="task-header-actions">
                <span className="tabular task-group-total">
                  {data.presentation.max} marks · Weight {data.presentation.weight} / {data.totalWeight}
                </span>
                <a
                  className="btn"
                  href={encodeURI(data.presentation.pdfPath)}
                  download="AI-Lab-Presentation-Marks-Breakdown.pdf"
                >
                  <Icon name="download" size={14} />
                  <span>Download PDF</span>
                </a>
              </div>
            </div>

            <div className="pres-rubric-strip">
              {data.presentation.sections.map((sec) => (
                <div key={sec.name} className="pres-rubric-cell" title={sec.summary}>
                  <span className="pres-rubric-name">{sec.name}</span>
                  <span className="pres-rubric-score tabular">{sec.marks}</span>
                </div>
              ))}
            </div>

            <div className="breakdown-pdf-frame">
              <PdfViewer src={data.presentation.pdfPath} maxFitWidth={780} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
