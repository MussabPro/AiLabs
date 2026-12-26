import type { StudentRecord } from '../types/models';

export function parseCsv(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      if (ch === '\r') i += 1;
      row.push(cell);
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  return rows;
}

function csvEscape(val: unknown): string {
  const s = val == null ? '' : String(val);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function triggerDownload(filename: string, csvText: string): void {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function rawComponentSum(s: StudentRecord): { obtained: number; max: number } {
  const sc = s.scores;
  const obtained =
    (sc.task_01.obtained ?? 0) +
    (sc.task_02a.obtained ?? 0) +
    (sc.task_02b.obtained ?? 0) +
    (sc.task_03.obtained ?? 0) +
    (sc.presentation.obtained ?? 0);
  const max = sc.task_01.max + sc.task_02a.max + sc.task_02b.max + sc.task_03.max + sc.presentation.max;
  return { obtained: Math.round(obtained * 100) / 100, max };
}

export function exportSectionCsv(section: 'C' | 'D', students: StudentRecord[]): void {
  const header = [
    'Section',
    'Roll Number',
    'Name',
    'T01 (/2)',
    'T02A (/5)',
    'T02B (/4)',
    'T03 (/2)',
    'Presentation (/15)',
    'Total (/28)',
    'Final (/10)',
    'Repository',
  ];
  const lines = [header.map(csvEscape).join(',')];
  for (const s of students) {
    const sc = s.scores;
    const sum = rawComponentSum(s);
    lines.push(
      [
        s.section,
        s.roll,
        s.name,
        sc.task_01.obtained ?? 0,
        sc.task_02a.obtained ?? 0,
        sc.task_02b.obtained ?? 0,
        sc.task_03.obtained ?? 0,
        sc.presentation.obtained ?? 0,
        `${sum.obtained}/${sum.max}`,
        s.final_total_10.toFixed(2),
        s.repo_url,
      ]
        .map(csvEscape)
        .join(','),
    );
  }
  triggerDownload(`ai-lab-section-${section.toLowerCase()}-marks.csv`, lines.join('\n'));
}

export function exportStudentCsv(student: StudentRecord): void {
  const header = ['Section', 'Roll Number', 'Name', 'Task', 'Check', 'Marks', 'Reason'];
  const lines = [header.map(csvEscape).join(',')];
  for (const c of student.checks) {
    lines.push(
      [
        student.section,
        student.roll,
        student.name,
        c.task,
        c.label || c.id,
        c.result,
        c.reason,
      ]
        .map(csvEscape)
        .join(','),
    );
  }
  lines.push(
    [
      student.section,
      student.roll,
      student.name,
      'Final / 10',
      'Weighted Total',
      student.final_total_10.toFixed(2),
      student.presentation_note.replace(/\s+/g, ' '),
    ]
      .map(csvEscape)
      .join(','),
  );
  triggerDownload(`ai-lab-${student.roll.toLowerCase()}-report.csv`, lines.join('\n'));
}
