import { useState } from 'react';
import type { AppData, Grade, SkuCategory, SkuItem } from '../types';
import { GRADES } from '../types';
import { deleteSkuItem, saveSkuItem, uid } from '../store';

const CATEGORIES: SkuCategory[] = ['Books', 'Uniform', 'Stationery', 'Other'];

export function FeeSkusPage({
  data,
  setData,
  onBack,
}: {
  data: AppData;
  setData: (d: AppData) => void;
  onBack: () => void;
}) {
  const schoolCode = data.settings.schoolCode || 'BNR';
  const [form, setForm] = useState<Partial<SkuItem> | null>(null);

  const startNew = () => {
    const n = data.counters.sku + 1;
    setForm({
      id: uid('sku'),
      schoolCode,
      skuCode: `${schoolCode}-ITEM-${String(n).padStart(3, '0')}`,
      name: '',
      category: 'Books',
      grade: 'Grade 1',
      amount: 0,
      active: true,
    });
  };

  const save = () => {
    if (!form?.name?.trim() || !form.skuCode?.trim()) {
      window.alert('Enter SKU code and name.');
      return;
    }
    setData(
      saveSkuItem(data, {
        id: form.id!,
        schoolCode: form.schoolCode || schoolCode,
        skuCode: form.skuCode!,
        name: form.name!,
        category: (form.category as SkuCategory) || 'Other',
        grade: form.grade as Grade | undefined,
        amount: Number(form.amount) || 0,
        active: form.active !== false,
      }),
    );
    setForm(null);
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <div className="eyebrow">FEES & FINANCE</div>
          <h2>Books, Uniform & SKU</h2>
          <p>
            School code: <strong>{schoolCode}</strong>. Generate SKU codes for books, uniforms and
            other items. Assign at admission when needed.
          </p>
        </div>
        <div className="toolbar" style={{ marginTop: 0 }}>
          <button className="btn" onClick={onBack}>
            ← Back
          </button>
          <button className="btn primary" onClick={startNew}>
            + Add SKU
          </button>
        </div>
      </div>

      {form && (
        <div className="panel">
          <div className="form-grid">
            <div className="field">
              <label>School Code</label>
              <input value={form.schoolCode || schoolCode} disabled />
            </div>
            <div className="field">
              <label>SKU Code</label>
              <input
                value={form.skuCode || ''}
                onChange={(e) => setForm({ ...form, skuCode: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Item Name</label>
              <input
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Category</label>
              <select
                value={form.category || 'Books'}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as SkuCategory })
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Grade</label>
              <select
                value={form.grade || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    grade: (e.target.value || undefined) as Grade | undefined,
                  })
                }
              >
                <option value="">All / Any</option>
                {GRADES.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Amount (₹)</label>
              <input
                type="number"
                value={form.amount ?? 0}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) || 0 })}
              />
            </div>
          </div>
          <div className="toolbar">
            <button className="btn primary" onClick={save}>
              Save SKU
            </button>
            <button className="btn" onClick={() => setForm(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="panel">
        {data.skuItems.length === 0 ? (
          <div className="empty">No SKU items yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>SKU Code</th>
                <th>Name</th>
                <th>Category</th>
                <th>Grade</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.skuItems.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.skuCode}</strong>
                  </td>
                  <td>{s.name}</td>
                  <td>{s.category}</td>
                  <td>{s.grade || 'Any'}</td>
                  <td>₹{s.amount}</td>
                  <td>
                    <div className="toolbar" style={{ marginTop: 0 }}>
                      <button className="btn sm" onClick={() => setForm(s)}>
                        Edit
                      </button>
                      <button
                        className="btn sm danger"
                        onClick={() => {
                          if (window.confirm('Delete this SKU?')) {
                            setData(deleteSkuItem(data, s.id));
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
