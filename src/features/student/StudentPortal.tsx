import { useState } from 'react';
import { Icon } from '../../components/ui/Icon';
import { decryptPayload, normRepo, normRoll, sha256Hex } from '../../lib/crypto';
import type { EncryptedPayload, FormulaConfig, StudentRecord } from '../../types/models';
import { StudentReport } from './StudentReport';

interface StudentPortalProps {
  formula: FormulaConfig;
}

export function StudentPortal({ formula }: StudentPortalProps) {
  const [roll, setRoll] = useState('');
  const [repo, setRepo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [record, setRecord] = useState<StudentRecord | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const r = normRoll(roll);
    const rp = normRepo(repo);
    if (!r || !rp) {
      setError('Enter both your roll number and group repository URL.');
      return;
    }

    setLoading(true);
    try {
      const material = `${r}::${rp}`;
      const lookup = (await sha256Hex(`lookup::${material}`)).slice(0, 24);
      const res = await fetch(`data/students/${lookup}.json`);
      if (!res.ok) throw new Error('missing');
      const enc = (await res.json()) as EncryptedPayload;
      const decrypted = await decryptPayload<StudentRecord>(enc, material);
      setRecord(decrypted);
    } catch {
      setRecord(null);
      setError('No record matched that roll number and repository URL.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-scroll">
      <div className="page-container">
        {!record ? (
          <div className="auth-box panel">
            <div className="panel-header">
              <h2 id="student-login-heading" className="panel-title">My Result</h2>
            </div>
            <div className="panel-body">
              <form onSubmit={handleSubmit} aria-labelledby="student-login-heading" className="auth-form">
                <div className="field">
                  <label htmlFor="student-roll-input" className="field-label">
                    Roll number
                  </label>
                  <span id="student-roll-hint" className="field-hint">
                    Format: 24014119-131
                  </span>
                  <input
                    id="student-roll-input"
                    name="roll"
                    type="text"
                    className="input"
                    aria-describedby="student-roll-hint"
                    aria-invalid={error ? 'true' : undefined}
                    value={roll}
                    onChange={(e) => {
                      setRoll(e.target.value);
                      if (error) setError(null);
                    }}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="student-repo-input" className="field-label">
                    Group repository URL
                  </label>
                  <span id="student-repo-hint" className="field-hint">
                    Format: https://github.com/owner/AI-F26-Project-...
                  </span>
                  <input
                    id="student-repo-input"
                    name="repository"
                    type="text"
                    className="input"
                    aria-describedby="student-repo-hint"
                    aria-invalid={error ? 'true' : undefined}
                    value={repo}
                    onChange={(e) => {
                      setRepo(e.target.value);
                      if (error) setError(null);
                    }}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                  />
                </div>

                {error && (
                  <p role="alert" className="form-error">
                    <Icon name="alert" size={14} />
                    <span>{error}</span>
                  </p>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                  <button type="submit" className="btn btn--primary" disabled={loading}>
                    {loading ? 'Decrypting…' : 'Open report'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setRecord(null);
                  setError(null);
                }}
              >
                <Icon name="arrow-left" size={14} />
                <span>Look up another record</span>
              </button>
            </div>
            <StudentReport student={record} formula={formula} showExport />
          </div>
        )}
      </div>
    </div>
  );
}
