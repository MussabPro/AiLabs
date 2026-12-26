import { useCallback, useEffect, useState } from 'react';
import { ToastRegion } from './components/ui/Toast';
import { MarksBreakdown } from './features/breakdown/MarksBreakdown';
import { CourseWorkspace } from './features/course/CourseWorkspace';
import { StudentPortal } from './features/student/StudentPortal';
import { TeacherPortal } from './features/teacher/TeacherPortal';
import type { FormulaConfig, ToastItem } from './types/models';

type Area = 'course' | 'breakdown' | 'student' | 'teacher';

const DEFAULT_FORMULA: FormulaConfig = {
  totalWeight: 10,
  roundingStep: 0.25,
  components: [
    { key: 'task_01', code: 'T01', name: 'Task 01: GitHub profile', max: 2, weight: 1 },
    { key: 'task_02a', code: 'T02A', name: 'Task 02A: Group & repository', max: 5, weight: 2 },
    { key: 'task_02b', code: 'T02B', name: 'Task 02B: Setup & branch', max: 4, weight: 2 },
    { key: 'task_03', code: 'T03', name: 'Task 03: Project proposal', max: 2, weight: 2 },
    { key: 'presentation', code: 'P', name: 'Presentation & demonstration', max: 15, weight: 3 },
  ],
};

const AREA_TITLES: Record<Area, string> = {
  course: 'Course | AI Lab',
  breakdown: 'Marks Breakdown | AI Lab',
  student: 'My Result | AI Lab',
  teacher: 'Teacher | AI Lab',
};

const AREA_HASHES: Record<Area, string> = {
  course: 'course',
  breakdown: 'marks-breakdown',
  student: 'my-result',
  teacher: 'teacher',
};

function areaFromHash(): Area {
  const h = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (h === 'marks-breakdown' || h === 'breakdown' || h === 'marks') return 'breakdown';
  if (h === 'result' || h === 'my-result' || h === 'student') return 'student';
  if (h === 'teacher') return 'teacher';
  return 'course';
}

export function App() {
  const [area, setArea] = useState<Area>(areaFromHash);
  const [formula, setFormula] = useState<FormulaConfig>(DEFAULT_FORMULA);
  const [requestedCoursePath, setRequestedCoursePath] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    fetch('data/formula.json')
      .then((r) => (r.ok ? r.json() : DEFAULT_FORMULA))
      .then((cfg: FormulaConfig) => setFormula(cfg))
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.title = AREA_TITLES[area];
  }, [area]);

  useEffect(() => {
    const onHash = () => setArea(areaFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const switchArea = (next: Area, buttonEl?: HTMLButtonElement | null) => {
    setArea(next);
    window.history.replaceState(null, '', `#${AREA_HASHES[next]}`);
    buttonEl?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const handleOpenCourseSpec = useCallback((specPath: string) => {
    setRequestedCoursePath(specPath);
    setArea('course');
    window.history.replaceState(null, '', '#course');
  }, []);

  const handleConsumedCoursePath = useCallback(() => {
    setRequestedCoursePath(null);
  }, []);

  const pushToast = useCallback((message: string, tone: 'default' | 'failed' = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <div className={`app-shell ${area === 'course' ? 'app-shell--locked' : ''}`}>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to content
      </a>

      <header className="topbar">
        <div className="topbar-left">
          <h1 className="brand-title">AI Lab</h1>
        </div>

        <nav className="primary-nav" aria-label="Primary">
          <button
            type="button"
            className="nav-item"
            aria-current={area === 'course' ? 'page' : undefined}
            onClick={(e) => switchArea('course', e.currentTarget)}
          >
            Course
          </button>
          <button
            type="button"
            className="nav-item"
            aria-current={area === 'breakdown' ? 'page' : undefined}
            onClick={(e) => switchArea('breakdown', e.currentTarget)}
          >
            Marks Breakdown
          </button>
          <button
            type="button"
            className="nav-item"
            aria-current={area === 'student' ? 'page' : undefined}
            onClick={(e) => switchArea('student', e.currentTarget)}
          >
            My Result
          </button>
          <button
            type="button"
            className="nav-item"
            aria-current={area === 'teacher' ? 'page' : undefined}
            onClick={(e) => switchArea('teacher', e.currentTarget)}
          >
            Teacher
          </button>
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} className="app-main">
        {area === 'course' && (
          <CourseWorkspace
            requestedPath={requestedCoursePath}
            onConsumedRequestedPath={handleConsumedCoursePath}
          />
        )}
        {area === 'breakdown' && (
          <MarksBreakdown formula={formula} onOpenCourseSpec={handleOpenCourseSpec} />
        )}
        {area === 'student' && <StudentPortal formula={formula} />}
        {area === 'teacher' && <TeacherPortal formula={formula} onToast={pushToast} />}
      </main>

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
