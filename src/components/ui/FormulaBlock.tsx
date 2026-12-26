import katex from 'katex';
import type { FormulaConfig, StudentRecord } from '../../types/models';

interface FormulaBlockProps {
  formula: FormulaConfig;
  student?: StudentRecord;
}

function renderLatex(tex: string): string {
  return katex.renderToString(tex, {
    displayMode: true,
    throwOnError: false,
    strict: 'ignore',
  });
}

function fmtNum(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

export function FormulaBlock({ formula, student }: FormulaBlockProps) {
  const sumW = fmtNum(formula.totalWeight);
  const symbolicTex = `\\text{Final}_{10} = \\operatorname{round}_{0.25}\\!\\left(\\sum_{i \\in \\{T01,\\,T02A,\\,T02B,\\,T03,\\,P\\}} w_i \\cdot \\frac{m_i}{M_i}\\right), \\qquad \\sum_i w_i = ${sumW}`;

  let substitutedTex = '';
  if (student) {
    const sc = student.scores;
    const lateSet = new Set(
      (student.late_flags || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    );

    const entries: Array<{
      code: string;
      m: number;
      M: number;
      w: number;
      halved: boolean;
    }> = [
      { code: 'T01', m: sc.task_01.obtained ?? 0, M: sc.task_01.max, w: sc.task_01.weight, halved: false },
      { code: 'T02A', m: sc.task_02a.obtained ?? 0, M: sc.task_02a.max, w: sc.task_02a.weight, halved: lateSet.has('T02A') && (sc.task_02a.obtained ?? 0) > 0 },
      { code: 'T02B', m: sc.task_02b.obtained ?? 0, M: sc.task_02b.max, w: sc.task_02b.weight, halved: lateSet.has('T02B') && (sc.task_02b.obtained ?? 0) > 0 },
      { code: 'T03', m: sc.task_03.obtained ?? 0, M: sc.task_03.max, w: sc.task_03.weight, halved: lateSet.has('T03') && (sc.task_03.obtained ?? 0) > 0 },
      { code: 'P', m: sc.presentation.obtained ?? 0, M: sc.presentation.max, w: sc.presentation.weight, halved: false },
    ];

    const terms = entries.map((e) => {
      if (e.halved) {
        const preLate = fmtNum(e.m * 2);
        return `${fmtNum(e.w)}\\cdot\\frac{0.5\\times ${preLate}}{${fmtNum(e.M)}}`;
      }
      return `${fmtNum(e.w)}\\cdot\\frac{${fmtNum(e.m)}}{${fmtNum(e.M)}}`;
    });

    const unrounded =
      entries.reduce((acc, e) => acc + e.w * (e.m / e.M), 0) + (student.uniform_adj || 0);
    const adjPart =
      student.uniform_adj && student.uniform_adj !== 0
        ? ` + ${fmtNum(student.uniform_adj)}`
        : '';

    substitutedTex = `\\text{Final}_{10} = \\operatorname{round}_{0.25}\\!\\left(${terms.join(' + ')}${adjPart}\\right) = \\operatorname{round}_{0.25}(${unrounded.toFixed(2)}) = ${student.final_total_10.toFixed(2)}`;
  }

  return (
    <div className="formula-stack">
      <div
        className="katex-wrap"
        dangerouslySetInnerHTML={{ __html: renderLatex(symbolicTex) }}
      />
      {substitutedTex && (
        <div
          className="katex-wrap katex-wrap--sub"
          dangerouslySetInnerHTML={{ __html: renderLatex(substitutedTex) }}
        />
      )}
    </div>
  );
}
