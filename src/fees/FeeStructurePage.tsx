import { useState } from 'react';
import type { AppData, FeeStructureRow } from '../types';
import { GRADES } from '../types';
import { saveFeeStructures } from '../store';
import { defaultFeeStructures } from './defaults';

export function FeeStructurePage({
  data,
  setData,
  onBack,
}: {
  data: AppData;
  setData: (d: AppData) => void;
  onBack: () => void;
}) {
  const year = data.settings.academicYear;
  const [rows, setRows] = useState<FeeStructureRow[]>(() => {
    const existing = data.feeStructures.filter((r) => r.academicYear === year);
    return existing.length ? existing : defaultFeeStructures(year);
  });
  const [saved, setSaved] = useState(false);

  const updateRow = (grade: string, patch: Partial<FeeStructureRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.grade === grade ? { ...r, ...patch, academicYear: year } : r)),
    );
    setSaved(false);
  };

  const handleSave = () => {
    const others = data.feeStructures.filter((r) => r.academicYear !== year);
    setData(saveFeeStructures(data, [...rows, ...others]));
    setSaved(true);
  };

  const handleReset = () => {
    setRows(defaultFeeStructures(year));
    setSaved(false);
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <div className="eyebrow">FEES & FINANCE</div>
          <h2>Fee Structure</h2>
          <p>
            Academic Year <strong>{year}</strong>. New Admission Fee vs Continuing / Same Class
            Term Fees. Co-curricular for higher classes. Other activity is entered per student at
            admission (Class I–X new only).
          </p>
        </div>
        <div className="toolbar" style={{ marginTop: 0 }}>
          <button className="btn" onClick={onBack}>
            ← Back
          </button>
          <button className="btn" onClick={handleReset}>
            Reset Defaults
          </button>
          <button className="btn primary" onClick={handleSave}>
            Save Structure
          </button>
        </div>
      </div>

      {saved && (
        <div className="status-row">
          <div className="status-pill">Saved for AY {year}</div>
        </div>
      )}

      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>Grade</th>
              <th>New Admission Fee (₹)</th>
              <th>Continuing / Same Class (₹)</th>
              <th>Co-curricular (₹)</th>
              <th>Other Activity</th>
            </tr>
          </thead>
          <tbody>
            {GRADES.map((g) => {
              const row = rows.find((r) => r.grade === g) ?? {
                id: `fs_${g}`,
                academicYear: year,
                grade: g,
                newAdmissionFee: 0,
                continuingFee: 0,
                coCurricularFee: 0,
                allowsOtherActivityFee: false,
                sortOrder: 0,
              };
              return (
                <tr key={g}>
                  <td>
                    <strong>{g}</strong>
                  </td>
                  <td>
                    <input
                      type="number"
                      value={row.newAdmissionFee}
                      onChange={(e) =>
                        updateRow(g, { newAdmissionFee: Number(e.target.value) || 0 })
                      }
                      style={{ width: 110 }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={row.continuingFee}
                      onChange={(e) =>
                        updateRow(g, { continuingFee: Number(e.target.value) || 0 })
                      }
                      style={{ width: 110 }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={row.coCurricularFee}
                      onChange={(e) =>
                        updateRow(g, { coCurricularFee: Number(e.target.value) || 0 })
                      }
                      style={{ width: 110 }}
                    />
                  </td>
                  <td>
                    {row.allowsOtherActivityFee ? (
                      <span className="tag">Manual at admission (new only)</span>
                    ) : (
                      <span className="tag muted">Not applicable</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
