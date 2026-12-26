import type { FormulaConfig } from '../../types/models';

interface FormulaKeyProps {
  formula: FormulaConfig;
}

export function FormulaKey({ formula }: FormulaKeyProps) {
  return (
    <div className="table-region" role="region" aria-label="Component weighting key">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Code</th>
            <th scope="col">Component</th>
            <th scope="col" className="col-num">Max (M)</th>
            <th scope="col" className="col-num">Weight (w)</th>
          </tr>
        </thead>
        <tbody>
          {formula.components.map((c) => (
            <tr key={c.code}>
              <th scope="row">{c.code}</th>
              <td>{c.name}</td>
              <td className="col-num">{c.max}</td>
              <td className="col-num">{c.weight}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
