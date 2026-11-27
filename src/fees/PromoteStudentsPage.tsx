import { useMemo, useState } from 'react';
import type { AppData, Grade } from '../types';
import { GRADES } from '../types';
import { assignContinuingFees } from '../store';

export function PromoteStudentsPage({
  data,
  setData,
  onBack,
  onOpenFees,
}: {
  data: AppData;
  setData: (d: AppData) => void;
  onBack: () => void;
  onOpenFees: () => void;
}) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toGrade, setToGrade] = useState<Grade>('Grade 1');
  const [academicYear, setAcademicYear] = useState(data.settings.academicYear);
  const [transportRequired, setTransportRequired] = useState(false);
  const [transportFee, setTransportFee] = useState(data.settings.transportFeeAmount);
  const [msg, setMsg] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.admissions;
    if (!q) return list;
    return list.filter(
      (a) =>
        a.studentName.toLowerCase().includes(q) ||
        a.admissionNumber.toLowerCase().includes(q) ||
        a.fatherPhone.includes(q),
    );
  }, [data.admissions, query]);

  const selected = data.admissions.find((a) => a.id === selectedId) ?? null;

  const promote = () => {
    if (!selected) return;
    const result = assignContinuingFees(data, {
      admissionId: selected.id,
      toGrade,
      academicYear,
      transportRequired,
      transportFeeAmount: transportRequired ? transportFee : 0,
    });
    if ('error' in result) {
      setMsg(result.error);
      return;
    }
    setData(result.data);
    setMsg(
      `Fees assigned for ${selected.studentName} · ${toGrade} · AY ${academicYear}. Continuing fee applied.`,
    );
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <div className="eyebrow">ADMISSIONS · FEES</div>
          <h2>Promote & Assign Fees</h2>
          <p>
            For existing students moving to the next class. Assigns continuing / same-class term
            fees (not new admission fee). Other activity fee is only for new admissions.
          </p>
        </div>
        <div className="toolbar" style={{ marginTop: 0 }}>
          <button className="btn" onClick={onBack}>
            ← Back
          </button>
          <button className="btn" onClick={onOpenFees}>
            Go to Fee Collection
          </button>
        </div>
      </div>

      <div className="search-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search admitted student by name, admission no., or phone"
        />
        <button className="btn blue" type="button">
          Search
        </button>
      </div>

      <div className="two">
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Admitted Students</h3>
          {matches.length === 0 ? (
            <div className="empty">No admissions yet.</div>
          ) : (
            <div className="result-list">
              {matches.map((a) => (
                <button
                  key={a.id}
                  className={`result-item ${selectedId === a.id ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedId(a.id);
                    setToGrade(a.confirmedGrade);
                    setMsg('');
                  }}
                >
                  <strong>
                    {a.admissionNumber} · {a.studentName}
                  </strong>
                  <span>
                    Current: {a.confirmedGrade} · AY {a.academicYear}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          {!selected ? (
            <div className="empty">Select a student to promote.</div>
          ) : (
            <>
              <h3 style={{ marginTop: 0 }}>{selected.studentName}</h3>
              <div className="note">
                Continuing students get <strong>Same Class Term Fees</strong> for the new grade —
                not New Admission Fee.
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Promote To Grade</label>
                  <select
                    value={toGrade}
                    onChange={(e) => setToGrade(e.target.value as Grade)}
                  >
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Academic Year</label>
                  <input
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Transport Required?</label>
                  <select
                    value={transportRequired ? 'yes' : 'no'}
                    onChange={(e) => setTransportRequired(e.target.value === 'yes')}
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </select>
                </div>
                <div className="field">
                  <label>Transport Fee (₹)</label>
                  <input
                    type="number"
                    value={transportFee}
                    onChange={(e) => setTransportFee(Number(e.target.value) || 0)}
                    disabled={!transportRequired}
                  />
                </div>
              </div>
              {msg && <div className="note">{msg}</div>}
              <div className="toolbar">
                <button className="btn primary" onClick={promote}>
                  Assign Continuing Fees
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
