import { useCallback, useEffect, useState } from 'react';
import type { WorkflowFlow, WorkflowNode, WorkflowNodeState } from '../../types/models';
import { Icon, type IconName } from '../ui/Icon';

const STUDIO_PORTS = [5056, 5055];

interface LayoutSpec {
  id: string;
  name: string;
  sub: string;
  icon: IconName;
  x: number;
  y: number;
  deps: string[];
}

const NODE_W = 164;
const NODE_H = 68;

const CANVAS_NODES: LayoutSpec[] = [
  { id: 'load_data', name: 'Load data', sub: 'Workbook', icon: 'database', x: 24, y: 156, deps: [] },
  { id: 'task_01', name: 'Task 01', sub: 'GitHub URL', icon: 'check', x: 232, y: 24, deps: ['load_data'] },
  { id: 'task_02a', name: 'Task 02A', sub: 'Group & repo', icon: 'folder', x: 232, y: 156, deps: ['load_data'] },
  { id: 'presentation', name: 'Presentation', sub: 'Sheet scores', icon: 'presentation', x: 232, y: 288, deps: ['load_data'] },
  { id: 'task_02b', name: 'Task 02B', sub: 'OCR & branch', icon: 'file-code', x: 440, y: 90, deps: ['load_data', 'task_02a'] },
  { id: 'task_03', name: 'Task 03', sub: 'Gmail label', icon: 'mail', x: 440, y: 222, deps: ['load_data', 'task_02a'] },
  {
    id: 'final_marks',
    name: 'Final marks',
    sub: 'Weighted / 10',
    icon: 'calculator',
    x: 648,
    y: 156,
    deps: ['task_01', 'task_02a', 'task_02b', 'task_03', 'presentation'],
  },
  { id: 'build_site', name: 'Build site', sub: 'Static bundle', icon: 'globe', x: 856, y: 156, deps: ['final_marks'] },
];

const DEFAULT_FLOWS: WorkflowFlow[] = [
  { id: 'remark_c', label: 'Re-mark section C' },
  { id: 'remark_d', label: 'Re-mark section D' },
  { id: 'refresh_task03', label: 'Fetch emails and update Task 03' },
  { id: 'refresh_task02b', label: 'Refresh branches & screenshots' },
];

function stateMeta(state: WorkflowNodeState): { label: string; icon: IconName; cls: string } {
  switch (state) {
    case 'running':
      return { label: 'Running', icon: 'spinner', cls: 'wf-state--running' };
    case 'done':
      return { label: 'Done', icon: 'check', cls: 'wf-state--done' };
    case 'failed':
      return { label: 'Failed', icon: 'x', cls: 'wf-state--failed' };
    case 'needs_review':
      return { label: 'Needs review', icon: 'alert', cls: 'wf-state--review' };
    default:
      return { label: 'Idle', icon: 'minus', cls: 'wf-state--idle' };
  }
}

interface WorkflowCanvasProps {
  onToast: (message: string, tone?: 'default' | 'failed') => void;
}

export function WorkflowCanvas({ onToast }: WorkflowCanvasProps) {
  const [runnerOnline, setRunnerOnline] = useState<boolean>(false);
  const [studioBase, setStudioBase] = useState<string>('http://127.0.0.1:5056');
  const [busy, setBusy] = useState<boolean>(false);
  const [flows, setFlows] = useState<WorkflowFlow[]>(DEFAULT_FLOWS);
  const [states, setStates] = useState<Record<string, WorkflowNode>>(() => {
    const map: Record<string, WorkflowNode> = {};
    for (const n of CANVAS_NODES) {
      map[n.id] = { id: n.id, name: n.name, deps: n.deps, state: 'done' };
    }
    return map;
  });

  const probeStatus = useCallback(async () => {
    for (const port of STUDIO_PORTS) {
      const base = `http://127.0.0.1:${port}`;
      try {
        const ctrl = new AbortController();
        const timer = window.setTimeout(() => ctrl.abort(), 1200);
        const res = await fetch(`${base}/api/studio/status`, { signal: ctrl.signal });
        window.clearTimeout(timer);
        if (!res.ok) continue;
        const data = (await res.json()) as {
          available: boolean;
          nodes: WorkflowNode[];
          flows: WorkflowFlow[];
        };
        if (!data.available) continue;
        setStudioBase(base);
        setRunnerOnline(true);
        if (Array.isArray(data.flows) && data.flows.length > 0) {
          setFlows(data.flows.filter((f) => f.id !== 'all'));
        }
        if (Array.isArray(data.nodes)) {
          const next: Record<string, WorkflowNode> = {};
          for (const n of data.nodes) next[n.id] = n;
          setStates((prev) => ({ ...prev, ...next }));
        }
        return;
      } catch {
        // try next port
      }
    }
    setRunnerOnline(false);
  }, []);

  useEffect(() => {
    probeStatus();
  }, [probeStatus]);

  const triggerRun = async (payload: { nodeId?: string; flowId?: string }) => {
    if (!runnerOnline || busy) return;
    setBusy(true);

    if (payload.nodeId) {
      const id = payload.nodeId;
      setStates((prev) => ({
        ...prev,
        [id]: { ...prev[id], state: 'running' },
      }));
    } else if (payload.flowId === 'all') {
      setStates((prev) => {
        const copy = { ...prev };
        for (const k of Object.keys(copy)) copy[k] = { ...copy[k], state: 'running' };
        return copy;
      });
    }

    try {
      const res = await fetch(`${studioBase}/api/studio/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok: boolean;
        toast: string;
        nodes?: WorkflowNode[];
      };
      if (Array.isArray(data.nodes)) {
        const next: Record<string, WorkflowNode> = {};
        for (const n of data.nodes) next[n.id] = n;
        setStates((prev) => ({ ...prev, ...next }));
      }
      onToast(data.toast || 'Workflow finished.', data.ok ? 'default' : 'failed');
    } catch {
      setRunnerOnline(false);
      onToast('Start the local runner with make studio and try again.', 'failed');
    } finally {
      setBusy(false);
    }
  };

  const posMap = Object.fromEntries(CANVAS_NODES.map((n) => [n.id, n]));

  return (
    <section className="panel" aria-label="Workflow Studio">
      <div className="panel-header wf-toolbar">
        <div>
          {runnerOnline ? (
            <span className="status-tag status-tag--strong">
              <Icon name="check" size={12} />
              <span>Local runner connected</span>
            </span>
          ) : (
            <p className="wf-readonly-note" style={{ margin: 0 }}>
              View-only on static hosting. Run <code>make studio</code> locally to execute nodes.
            </p>
          )}
        </div>

        <div className="wf-actions">
          {flows.map((f) => (
            <button
              key={f.id}
              type="button"
              className="btn"
              disabled={!runnerOnline || busy}
              onClick={() => triggerRun({ flowId: f.id })}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            className="btn btn--primary"
            disabled={!runnerOnline || busy}
            onClick={() => triggerRun({ flowId: 'all' })}
          >
            <Icon name="play" size={11} />
            <span>Run everything</span>
          </button>
        </div>
      </div>

      <div className="wf-scroll" tabIndex={0} role="region" aria-label="Workflow node canvas">
        <div className="wf-stage">
          <svg className="wf-edges" width="1044" height="384" aria-hidden="true">
            {CANVAS_NODES.flatMap((target) =>
              target.deps.map((depId) => {
                const src = posMap[depId];
                if (!src) return null;
                const x1 = src.x + NODE_W;
                const y1 = src.y + NODE_H / 2;
                const x2 = target.x;
                const y2 = target.y + NODE_H / 2;
                const dx = Math.max(40, (x2 - x1) * 0.5);
                const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
                return (
                  <g key={`${depId}->${target.id}`}>
                    <path d={d} className="wf-edge-path" />
                    <circle cx={x2} cy={y2} r="2.5" className="wf-edge-port" />
                  </g>
                );
              }),
            )}
          </svg>

          {CANVAS_NODES.map((spec) => {
            const st = states[spec.id]?.state ?? 'idle';
            const meta = stateMeta(st);
            const isStale = Boolean(states[spec.id]?.stale);
            return (
              <div
                key={spec.id}
                className={`wf-node ${meta.cls}`}
                style={{ left: spec.x, top: spec.y, width: NODE_W, height: NODE_H }}
              >
                <div className="wf-node-top">
                  <span className="wf-node-title">
                    <Icon name={spec.icon} size={14} />
                    <span>{spec.name}</span>
                  </span>
                  <button
                    type="button"
                    className="wf-node-run"
                    aria-label={`Run ${spec.name}`}
                    disabled={!runnerOnline || busy}
                    onClick={() => triggerRun({ nodeId: spec.id })}
                  >
                    <Icon name="play" size={10} />
                  </button>
                </div>

                <div className="wf-node-bottom">
                  <span className="wf-node-sub">{isStale ? 'Stale' : spec.sub}</span>
                  <span className="wf-node-status">
                    <Icon name={meta.icon} size={11} />
                    <span>{meta.label}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
