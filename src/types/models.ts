export interface CatalogFileNode {
  type: 'file';
  name: string;
  path: string;
  ext: string;
  size: number;
  pdfPath?: string;
  slideCount?: number;
  conversion?: string;
}

export interface CatalogDirNode {
  type: 'dir';
  name: string;
  path: string;
  children: CatalogNode[];
}

export type CatalogNode = CatalogDirNode | CatalogFileNode;

export interface FormulaComponentMeta {
  key: 'task_01' | 'task_02a' | 'task_02b' | 'task_03' | 'presentation';
  code: 'T01' | 'T02A' | 'T02B' | 'T03' | 'P';
  name: string;
  max: number;
  weight: number;
}

export interface FormulaConfig {
  totalWeight: number;
  roundingStep: number;
  components: FormulaComponentMeta[];
}

export interface EncryptedPayload {
  v: number;
  alg: string;
  kdf: string;
  iter: number;
  salt: string;
  iv: string;
  ct: string;
  status?: string;
  message?: string;
}

export interface ComponentScore {
  obtained: number | null;
  max: number;
  weight: number;
  status?: string;
}

export interface StudentCheck {
  task: string;
  id: string;
  label?: string;
  result: number | string;
  code: string;
  reason: string;
  evidence: string;
}

export interface StudentRecord {
  section: 'C' | 'D';
  roll: string;
  name: string;
  repo_url: string;
  repo_name: string;
  scores: {
    task_01: ComponentScore;
    task_02a: ComponentScore;
    task_02b: ComponentScore;
    task_03: ComponentScore;
    presentation: ComponentScore;
  };
  raw_total_10: number;
  uniform_adj: number;
  final_total_10: number;
  late_flags: string;
  plagiarism: boolean;
  presentation_note: string;
  checks: StudentCheck[];
}

export interface DistributionStats {
  count: number;
  ge8_count: number;
  ge8_pct: number;
  mean: number;
  min: number;
  max: number;
  buckets: Record<string, number>;
}

export interface ReviewItem {
  Section: string;
  'Roll Number': string;
  Name: string;
  Area: string;
  Issue: string;
  Details: string;
}

export interface SectionResults {
  section: 'C' | 'D';
  generated_at: string;
  weights: Record<string, number>;
  uniform_adjustment: number;
  task03_status: string;
  distribution_raw: DistributionStats;
  distribution_final: DistributionStats;
  students: StudentRecord[];
  review_items: ReviewItem[];
}

export interface TeacherBundle {
  generated_at: string;
  weights: Record<string, number>;
  uniform_adjustment: number;
  adjustment_rule: string;
  task03_status: string;
  plagiarism_matches: Array<Record<string, unknown>>;
  section_c: SectionResults;
  section_d: SectionResults;
}

export type WorkflowNodeState = 'idle' | 'running' | 'done' | 'failed' | 'needs_review';

export interface WorkflowNode {
  id: string;
  name: string;
  deps: string[];
  state: WorkflowNodeState;
  stale?: boolean;
  updated_at?: string | null;
  duration_ms?: number;
}

export interface WorkflowFlow {
  id: string;
  label: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'default' | 'failed';
}

export interface BreakdownComponentSummary {
  code: 'T01' | 'T02A' | 'T02B' | 'T03' | 'P';
  name: string;
  scope: 'Individual' | 'Group';
  max: number;
  weight: number;
  deadline: string;
  latePolicy: string;
  specPath: string;
}

export interface BreakdownCheckSpec {
  id: string;
  label: string;
  marks: number;
  detail: string;
}

export interface BreakdownTaskSpec {
  code: 'T01' | 'T02A' | 'T02B' | 'T03';
  title: string;
  scope: 'Individual' | 'Group';
  max: number;
  weight: number;
  deadline: string;
  latePolicy: string;
  specPath: string;
  checks: BreakdownCheckSpec[];
}

export interface BreakdownPresentationSection {
  name: string;
  marks: number;
  summary: string;
}

export interface MarksBreakdownData {
  semester: string;
  sections: string[];
  timezone: string;
  totalRawMarks: number;
  totalWeight: number;
  roundingStep: number;
  policies: string[];
  components: BreakdownComponentSummary[];
  tasks: BreakdownTaskSpec[];
  presentation: {
    code: 'P';
    title: string;
    scope: 'Group';
    max: number;
    weight: number;
    pdfPath: string;
    sections: BreakdownPresentationSection[];
  };
}
