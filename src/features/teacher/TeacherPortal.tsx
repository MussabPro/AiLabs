import { useMemo, useRef, useState } from 'react';
import { ComponentAverageChart, MarkDistributionChart } from '../../components/charts/TeacherCharts';
import { FormulaBlock } from '../../components/ui/FormulaBlock';
import { FormulaKey } from '../../components/ui/FormulaKey';
import { Icon } from '../../components/ui/Icon';
import { WorkflowCanvas } from '../../components/workflow/WorkflowCanvas';
import { decryptPayload } from '../../lib/crypto';
import { exportSectionCsv, rawComponentSum } from '../../lib/csv';
import type {
  EncryptedPayload,
  FormulaConfig,
  SectionResults,
  StudentRecord,
  TeacherBundle,
} from '../../types/models';
import { StudentReport } from '../student/StudentReport';

interface TeacherPortalProps {
  formula: FormulaConfig;
  onToast: (message: string, tone?: 'default' | 'failed') => void;
}

type SortKey = 'roll' | 'name' | 't01' | 't02a' | 't02b' | 't03' | 'pres' | 'total' | 'final';
type TeacherSubView = 'overview' | 'records' | 'studio';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function TeacherPortal({ formula, onToast }: TeacherPortalProps) {
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bundle, setBundle] = useState<TeacherBundle | null>(null);

  const [section, setSection] = useState<'C' | 'D'>('C');
  const [subView, setSubView] = useState<TeacherSubView>('overview');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('roll');
  const [sortDir, setSortDir] = useState<'ascending' | 'descending'>('ascending');
  const [showFormula, setShowFormula] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const modalRef = useRef<HTMLDialogElement | null>(null);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!password) {
      setError('Enter the teacher password.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('data/teacher.enc.json');
      if (!res.ok) throw new Error('missing');
      const enc = (await res.json()) as EncryptedPayload;
      if (enc.status === 'not_configured') {
        setError('Teacher bundle is not configured. Set TEACHER_PASSWORD in .env and run make build.');
        setLoading(false);
        return;
      }
      const dec = await decryptPayload<TeacherBundle>(enc, password);
      setBundle(dec);
    } catch {
      setError('Incorrect teacher password.');
    } finally {
      setLoading(false);
    }
  };

  const secData: SectionResults | null = bundle
    ? section === 'C'
      ? bundle.section_c
      : bundle.section_d
    : null;

  const overviewStats = useMemo(() => {
    if (!secData) return null;
    const finals = secData.students.map((s) => s.final_total_10);
    const n = finals.length;
    const sum = finals.reduce((a, b) => a + b, 0);
    const avg = n > 0 ? sum / n : 0;
    const highest = n > 0 ? Math.max(...finals) : 0;
    const lowest = n > 0 ? Math.min(...finals) : 0;
    const median = computeMedian(finals);
    const ge8 = finals.filter((v) => v >= 8).length;
    const ge8Pct = n > 0 ? (ge8 / n) * 100 : 0;
    return { n, avg, avgPct: avg * 10, highest, lowest, median, ge8, ge8Pct };
  }, [secData]);

  const sortedStudents = useMemo(() => {
    if (!secData) return [];
    const q = query.trim().toLowerCase();
    const filtered = secData.students.filter(
      (s) => !q || s.roll.toLowerCase().includes(q) || s.name.toLowerCase().includes(q),
    );
    const factor = sortDir === 'ascending' ? 1 : -1;

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'roll':
          return factor * collator.compare(a.roll, b.roll);
        case 'name':
          return factor * collator.compare(a.name, b.name);
        case 't01':
          return factor * ((a.scores.task_01.obtained ?? 0) - (b.scores.task_01.obtained ?? 0));
        case 't02a':
          return factor * ((a.scores.task_02a.obtained ?? 0) - (b.scores.task_02a.obtained ?? 0));
        case 't02b':
          return factor * ((a.scores.task_02b.obtained ?? 0) - (b.scores.task_02b.obtained ?? 0));
        case 't03':
          return factor * ((a.scores.task_03.obtained ?? 0) - (b.scores.task_03.obtained ?? 0));
        case 'pres':
          return factor * ((a.scores.presentation.obtained ?? 0) - (b.scores.presentation.obtained ?? 0));
        case 'total':
          return factor * (rawComponentSum(a).obtained - rawComponentSum(b).obtained);
        case 'final':
          return factor * (a.final_total_10 - b.final_total_10);
      }
    });
  }, [secData, query, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'ascending' ? 'descending' : 'ascending'));
    } else {
      setSortKey(key);
      setSortDir(key === 'roll' || key === 'name' ? 'ascending' : 'descending');
    }
  };

  const openStudentModal = (s: StudentRecord) => {
    setSelectedStudent(s);
    requestAnimationFrame(() => {
      if (modalRef.current && !modalRef.current.open) {
        modalRef.current.showModal();
      }
    });
  };

  if (!bundle || !secData || !overviewStats) {
    return (
      <div className="page-scroll">
        <div className="page-container">
          <div className="auth-box panel">
            <div className="panel-header">
              <h2 id="teacher-login-heading" className="panel-title">Teacher</h2>
            </div>
            <div className="panel-body">
              <form onSubmit={handleUnlock} aria-labelledby="teacher-login-heading" className="auth-form">
                <div className="field">
                  <label htmlFor="teacher-pw-input" className="field-label">
                    Password
                  </label>
                  <div className="input-group">
                    <input
                      id="teacher-pw-input"
                      name="password"
                      type={showPw ? 'text' : 'password'}
                      className="input"
                      autoComplete="current-password"
                      aria-invalid={error ? 'true' : undefined}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn--icon"
                      style={{ width: 36, minHeight: 36 }}
                      aria-pressed={showPw}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPw((v) => !v)}
                    >
                      <Icon name={showPw ? 'eye-off' : 'eye'} size={15} />
                    </button>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="form-error">
                    <Icon name="alert" size={14} />
                    <span>{error}</span>
                  </p>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                  <button type="submit" className="btn btn--primary" disabled={loading}>
                    <Icon name="lock" size={13} />
                    <span>{loading ? 'Unlocking…' : 'Unlock'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const columns: Array<{ key: SortKey; label: string; numeric?: boolean }> = [
    { key: 'roll', label: 'Roll Number' },
    { key: 'name', label: 'Name' },
    { key: 't01', label: 'T01', numeric: true },
    { key: 't02a', label: 'T02A', numeric: true },
    { key: 't02b', label: 'T02B', numeric: true },
    { key: 't03', label: 'T03', numeric: true },
    { key: 'pres', label: 'Presentation', numeric: true },
    { key: 'total', label: 'Total', numeric: true },
    { key: 'final', label: 'Final / 10', numeric: true },
  ];

  const studentFlags = selectedStudent
    ? secData.review_items.filter((r) => r['Roll Number'] === selectedStudent.roll)
    : [];

  return (
    <div className="page-scroll">
      <div className="page-container">
        {/* Top Teacher Control Bar: Section C / D strictly separate + Subview Switcher */}
        <div className="teacher-bar">
          <div className="teacher-bar-left">
            {subView !== 'studio' && (
              <div className="segmented" role="group" aria-label="Section selector">
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={section === 'C'}
                  onClick={() => setSection('C')}
                >
                  Section C
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={section === 'D'}
                  onClick={() => setSection('D')}
                >
                  Section D
                </button>
              </div>
            )}

            <div className="segmented" role="tablist" aria-label="Teacher views">
              <button
                type="button"
                role="tab"
                className="segmented-btn"
                aria-selected={subView === 'overview'}
                onClick={() => setSubView('overview')}
              >
                Overview
              </button>
              <button
                type="button"
                role="tab"
                className="segmented-btn"
                aria-selected={subView === 'records'}
                onClick={() => setSubView('records')}
              >
                Records
              </button>
              <button
                type="button"
                role="tab"
                className="segmented-btn"
                aria-selected={subView === 'studio'}
                onClick={() => setSubView('studio')}
              >
                Workflow Studio
              </button>
            </div>
          </div>
        </div>

        {/* 6.1 Overview */}
        {subView === 'overview' && (
          <div className="report-stack">
            <div className="metrics-grid">
              <div className="metric-box panel">
                <span className="metric-label">Students</span>
                <span className="metric-value tabular">{overviewStats.n}</span>
              </div>
              <div className="metric-box panel">
                <span className="metric-label">Average</span>
                <span className="metric-value tabular">
                  {overviewStats.avg.toFixed(2)}{' '}
                  <span className="metric-sub">({overviewStats.avgPct.toFixed(1)}%)</span>
                </span>
              </div>
              <div className="metric-box panel">
                <span className="metric-label">Median</span>
                <span className="metric-value tabular">{overviewStats.median.toFixed(2)}</span>
              </div>
              <div className="metric-box panel">
                <span className="metric-label">Highest / Lowest</span>
                <span className="metric-value tabular">
                  {overviewStats.highest.toFixed(2)} <span className="metric-sub">/ {overviewStats.lowest.toFixed(2)}</span>
                </span>
              </div>
              <div className="metric-box panel">
                <span className="metric-label">Scoring 8 or Higher</span>
                <span className="metric-value tabular">
                  {overviewStats.ge8}{' '}
                  <span className="metric-sub">({overviewStats.ge8Pct.toFixed(1)}%)</span>
                </span>
              </div>
            </div>

            <div className="overview-charts-grid">
              <section className="panel" aria-labelledby="dist-heading">
                <div className="panel-header">
                  <h3 id="dist-heading" className="panel-title">
                    Mark Distribution
                  </h3>
                </div>
                <div className="panel-body">
                  <MarkDistributionChart
                    students={secData.students}
                    average={overviewStats.avg}
                  />
                </div>
              </section>

              <section className="panel" aria-labelledby="comp-avg-heading">
                <div className="panel-header">
                  <h3 id="comp-avg-heading" className="panel-title">
                    Component Average (%)
                  </h3>
                </div>
                <div className="panel-body">
                  <ComponentAverageChart students={secData.students} />
                </div>
              </section>
            </div>
          </div>
        )}

        {/* 6.2 Records Table */}
        {subView === 'records' && (
          <div className="report-stack">
            <div className="records-toolbar">
              <search className="records-search">
                <label htmlFor="records-search-input" className="visually-hidden">
                  Search Section {section} by name or roll number
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="records-search-input"
                    type="search"
                    className="input"
                    placeholder="Search name or roll number"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </div>
              </search>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn"
                  aria-expanded={showFormula}
                  onClick={() => setShowFormula((v) => !v)}
                >
                  <span>{showFormula ? 'Hide formula & key' : 'Formula & key'}</span>
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => exportSectionCsv(section, sortedStudents)}
                >
                  <Icon name="download" size={14} />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {showFormula && (
              <section className="panel" aria-label="Weighting formula and key">
                <div className="panel-body" style={{ display: 'grid', gap: 16 }}>
                  <FormulaBlock formula={formula} />
                  <FormulaKey formula={formula} />
                </div>
              </section>
            )}

            <div className="visually-hidden" role="status" aria-live="polite">
              {`Sorted by ${sortKey}, ${sortDir}, ${sortedStudents.length} students`}
            </div>

            <div className="records-meta-bar tabular">
              <span>{`${sortedStudents.length} of ${secData.students.length} students`}</span>
              <span>Select a row for full report</span>
            </div>

            <div
              className="table-region table-region--tall"
              tabIndex={0}
              role="region"
              aria-labelledby="records-caption"
            >
              <table className="data-table">
                <caption id="records-caption" className="visually-hidden">
                  Section {section} student records
                </caption>
                <thead>
                  <tr>
                    {columns.map((col) => {
                      const isActive = sortKey === col.key;
                      return (
                        <th
                          key={col.key}
                          scope="col"
                          className={col.numeric ? 'col-num' : undefined}
                          aria-sort={isActive ? sortDir : undefined}
                        >
                          <button
                            type="button"
                            className={`sort-btn ${col.numeric ? 'sort-btn--num' : ''}`}
                            aria-description="Sortable"
                            onClick={() => toggleSort(col.key)}
                          >
                            <span>{col.label}</span>
                            <Icon
                              name={
                                !isActive
                                  ? 'sort'
                                  : sortDir === 'ascending'
                                    ? 'sort-asc'
                                    : 'sort-desc'
                              }
                              size={13}
                            />
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {sortedStudents.map((s) => {
                    const sc = s.scores;
                    const sum = rawComponentSum(s);
                    return (
                      <tr
                        key={s.roll}
                        className="clickable-row"
                        onClick={() => openStudentModal(s)}
                      >
                        <th scope="row">
                          <button
                            type="button"
                            className="row-link-btn tabular"
                            onClick={(e) => {
                              e.stopPropagation();
                              openStudentModal(s);
                            }}
                          >
                            {s.roll}
                          </button>
                        </th>
                        <td className="cell-name">{s.name}</td>
                        <td className="col-num tabular">{sc.task_01.obtained ?? 0}</td>
                        <td className="col-num tabular">{sc.task_02a.obtained ?? 0}</td>
                        <td className="col-num tabular">{sc.task_02b.obtained ?? 0}</td>
                        <td className="col-num tabular">{sc.task_03.obtained ?? 0}</td>
                        <td className="col-num tabular">{sc.presentation.obtained ?? 0}</td>
                        <td className="col-num tabular">
                          {sum.obtained} / {sum.max}
                        </td>
                        <td className="col-num tabular" style={{ fontWeight: 600 }}>
                          {s.final_total_10.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 7. Workflow Studio */}
        {subView === 'studio' && <WorkflowCanvas onToast={onToast} />}

        {/* 6.3 Student Record Modal */}
        <dialog
          ref={modalRef}
          className="modal-dialog"
          aria-label={selectedStudent ? `Student report for ${selectedStudent.name}` : 'Student report'}
          onClick={(e) => {
            if (e.target === modalRef.current) {
              modalRef.current.close();
            }
          }}
        >
          {selectedStudent && (
            <div className="modal-inner">
              <div className="modal-topbar">
                <span className="explorer-heading">Student Record</span>
                <button
                  type="button"
                  className="btn btn--ghost btn--icon"
                  style={{ width: 28, minHeight: 28 }}
                  aria-label="Close student report"
                  onClick={() => modalRef.current?.close()}
                >
                  <Icon name="close" size={15} />
                </button>
              </div>
              <div className="modal-body">
                <StudentReport
                  student={selectedStudent}
                  formula={formula}
                  reviewFlags={studentFlags}
                  showExport
                />
              </div>
            </div>
          )}
        </dialog>
      </div>
    </div>
  );
}
