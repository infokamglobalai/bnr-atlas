import { useState } from 'react';
import type { AppData, FeePlan, FeePlanLine, Grade } from '../types';
import { GRADES } from '../types';
import { deleteFeePlan, saveFeePlan, todayISO, uid } from '../store';

const emptyLine = (): FeePlanLine => ({
  id: uid('fpline'),
  name: '',
  amount: 0,
  grade: 'All',
  optional: false,
});

export function FeePlansPage({
  data,
  setData,
  onBack,
}: {
  data: AppData;
  setData: (d: AppData) => void;
  onBack: () => void;
}) {
  const [editing, setEditing] = useState<FeePlan | null>(null);

  const startNew = () => {
    setEditing({
      id: uid('feeplan'),
      name: '',
      academicYear: data.settings.academicYear,
      description: '',
      active: true,
      lines: [emptyLine()],
      createdAt: new Date().toISOString(),
    });
  };

  const save = () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      window.alert('Enter a fee plan name.');
      return;
    }
    setData(saveFeePlan(data, editing));
    setEditing(null);
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <div className="eyebrow">FEES & FINANCE</div>
          <h2>Fee Plans</h2>
          <p>Create your own fee plan names and line items. Plans are dynamic for each academic year.</p>
        </div>
        <div className="toolbar" style={{ marginTop: 0 }}>
          <button className="btn" onClick={onBack}>
            ← Back
          </button>
          <button className="btn primary" onClick={startNew}>
            + New Fee Plan
          </button>
        </div>
      </div>

      {editing && (
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>
            {data.feePlans.some((p) => p.id === editing.id) ? 'Edit Plan' : 'New Plan'}
          </h3>
          <div className="form-grid">
            <div className="field">
              <label>Plan Name</label>
              <input
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="e.g. Term 1 Bundle 2026-27"
              />
            </div>
            <div className="field">
              <label>Academic Year</label>
              <input
                value={editing.academicYear}
                onChange={(e) => setEditing({ ...editing, academicYear: e.target.value })}
              />
            </div>
            <div className="field full">
              <label>Description</label>
              <textarea
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </div>
          </div>

          <h3>Line Items</h3>
          {editing.lines.map((line, idx) => (
            <div className="form-grid" key={line.id} style={{ marginBottom: 8 }}>
              <div className="field">
                <label>Name</label>
                <input
                  value={line.name}
                  onChange={(e) => {
                    const lines = [...editing.lines];
                    lines[idx] = { ...line, name: e.target.value };
                    setEditing({ ...editing, lines });
                  }}
                />
              </div>
              <div className="field">
                <label>Amount (₹)</label>
                <input
                  type="number"
                  value={line.amount}
                  onChange={(e) => {
                    const lines = [...editing.lines];
                    lines[idx] = { ...line, amount: Number(e.target.value) || 0 };
                    setEditing({ ...editing, lines });
                  }}
                />
              </div>
              <div className="field">
                <label>Grade</label>
                <select
                  value={line.grade ?? 'All'}
                  onChange={(e) => {
                    const lines = [...editing.lines];
                    lines[idx] = {
                      ...line,
                      grade: e.target.value as Grade | 'All',
                    };
                    setEditing({ ...editing, lines });
                  }}
                >
                  <option value="All">All Grades</option>
                  {GRADES.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Optional?</label>
                <select
                  value={line.optional ? 'yes' : 'no'}
                  onChange={(e) => {
                    const lines = [...editing.lines];
                    lines[idx] = { ...line, optional: e.target.value === 'yes' };
                    setEditing({ ...editing, lines });
                  }}
                >
                  <option value="no">Required</option>
                  <option value="yes">Optional</option>
                </select>
              </div>
            </div>
          ))}

          <div className="toolbar">
            <button
              className="btn"
              onClick={() =>
                setEditing({ ...editing, lines: [...editing.lines, emptyLine()] })
              }
            >
              + Add Line
            </button>
            <button className="btn primary" onClick={save}>
              Save Plan
            </button>
            <button className="btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
          <p className="hint" style={{ color: 'var(--muted)', fontSize: 12 }}>
            Created {todayISO()} · School can name plans freely.
          </p>
        </div>
      )}

      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Saved Plans</h3>
        {data.feePlans.length === 0 ? (
          <div className="empty">No custom fee plans yet. Click + New Fee Plan.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Year</th>
                <th>Lines</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.feePlans.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>{p.description}</div>
                  </td>
                  <td>{p.academicYear}</td>
                  <td>{p.lines.length}</td>
                  <td>
                    <span className={`tag ${p.active ? 'ok' : 'muted'}`}>
                      {p.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="toolbar" style={{ marginTop: 0 }}>
                      <button className="btn sm" onClick={() => setEditing(p)}>
                        Edit
                      </button>
                      <button
                        className="btn sm danger"
                        onClick={() => {
                          if (window.confirm('Delete this fee plan?')) {
                            setData(deleteFeePlan(data, p.id));
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
