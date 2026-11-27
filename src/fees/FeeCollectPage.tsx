import { useMemo, useState } from 'react';
import type { AppData, FeePayment, PaymentMode, StudentFeeAccount } from '../types';
import { PAYMENT_MODES } from '../types';
import { accountTotals, collectFeePayment, todayISO } from '../store';

export function FeeCollectPage({
  data,
  setData,
  onBack,
  onPrintReceipt,
}: {
  data: AppData;
  setData: (d: AppData) => void;
  onBack: () => void;
  onPrintReceipt: (paymentId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [allocs, setAllocs] = useState<
    Record<string, { amount: string; discount: string }>
  >({});
  const [paymentMode, setPaymentMode] = useState<'' | PaymentMode>('');
  const [paymentDate, setPaymentDate] = useState(todayISO());
  const [txn, setTxn] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.feeAccounts;
    return data.feeAccounts.filter(
      (a) =>
        a.studentName.toLowerCase().includes(q) ||
        a.admissionNumber?.toLowerCase().includes(q) ||
        a.applicationNumber?.toLowerCase().includes(q) ||
        a.phone.includes(q),
    );
  }, [data.feeAccounts, query]);

  const account = data.feeAccounts.find((a) => a.id === selectedId) ?? null;
  const totals = account ? accountTotals(account) : null;

  const selectAccount = (a: StudentFeeAccount) => {
    setSelectedId(a.id);
    setError('');
    const next: Record<string, { amount: string; discount: string }> = {};
    a.lines.forEach((l) => {
      next[l.id] = { amount: '', discount: '' };
    });
    setAllocs(next);
  };

  const pay = () => {
    if (!account) return;
    if (!paymentMode) {
      setError('Select payment mode.');
      return;
    }
    const allocations = Object.entries(allocs).map(([lineId, v]) => ({
      lineId,
      amount: Number(v.amount) || 0,
      discount: Number(v.discount) || 0,
    }));
    const result = collectFeePayment(data, {
      accountId: account.id,
      paymentDate,
      paymentMode,
      transactionNumber: txn,
      remarks,
      receivedBy: 'Office Desk',
      allocations,
    });
    if ('error' in result) {
      setError(result.error);
      return;
    }
    setData(result.data);
    onPrintReceipt(result.payment.id);
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <div className="eyebrow">FEES & FINANCE</div>
          <h2>Fee Collection</h2>
          <p>Search student · enter fee paid & discount · see balance · print A4 receipt.</p>
        </div>
        <button className="btn" onClick={onBack}>
          ← Back
        </button>
      </div>

      <div className="search-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by student name, admission no., application no., or phone"
        />
        <button className="btn blue" type="button">
          Search
        </button>
      </div>

      <div className="two">
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Fee Accounts</h3>
          {matches.length === 0 ? (
            <div className="empty">No fee accounts. Complete an admission first.</div>
          ) : (
            <div className="result-list">
              {matches.map((a) => {
                const t = accountTotals(a);
                return (
                  <button
                    key={a.id}
                    className={`result-item ${selectedId === a.id ? 'active' : ''}`}
                    onClick={() => selectAccount(a)}
                  >
                    <strong>
                      {a.studentName} · {a.grade}
                    </strong>
                    <span>
                      {a.admissionNumber || a.applicationNumber} · Balance ₹{t.balance} ·{' '}
                      {a.studentCategory === 'new_admission' ? 'New' : 'Continuing'}
                      {a.transportRequired ? ' · Transport' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel">
          {!account || !totals ? (
            <div className="empty">Select a student to collect fees.</div>
          ) : (
            <>
              <h3 style={{ marginTop: 0 }}>
                {account.studentName} · {account.grade}
              </h3>
              <div className="status-row">
                <div className="status-pill">Fee ₹{totals.feeAmount}</div>
                <div className="status-pill">Discount ₹{totals.discount}</div>
                <div className="status-pill">Paid ₹{totals.paid}</div>
                <div className="status-pill">Balance ₹{totals.balance}</div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Particulars</th>
                    <th>Fee</th>
                    <th>Paid</th>
                    <th>Bal</th>
                    <th>Pay now</th>
                    <th>Discount</th>
                  </tr>
                </thead>
                <tbody>
                  {account.lines.map((l) => (
                    <tr key={l.id}>
                      <td>{l.particular}</td>
                      <td>₹{l.feeAmount}</td>
                      <td>₹{l.paidAmount}</td>
                      <td>₹{l.balance}</td>
                      <td>
                        <input
                          type="number"
                          style={{ width: 80 }}
                          value={allocs[l.id]?.amount ?? ''}
                          onChange={(e) =>
                            setAllocs({
                              ...allocs,
                              [l.id]: {
                                amount: e.target.value,
                                discount: allocs[l.id]?.discount ?? '',
                              },
                            })
                          }
                          disabled={l.balance <= 0}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          style={{ width: 80 }}
                          value={allocs[l.id]?.discount ?? ''}
                          onChange={(e) =>
                            setAllocs({
                              ...allocs,
                              [l.id]: {
                                amount: allocs[l.id]?.amount ?? '',
                                discount: e.target.value,
                              },
                            })
                          }
                          disabled={l.balance <= 0}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="form-grid" style={{ marginTop: 12 }}>
                <div className="field">
                  <label>Payment Date</label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as '' | PaymentMode)}
                  >
                    <option value="">Select</option>
                    {PAYMENT_MODES.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>UTR / Transaction No.</label>
                  <input
                    value={txn}
                    onChange={(e) => setTxn(e.target.value)}
                    disabled={paymentMode === 'Cash'}
                    placeholder={paymentMode === 'Cash' ? 'Not needed for cash' : 'UTR number'}
                  />
                </div>
                <div className="field">
                  <label>Remarks</label>
                  <input value={remarks} onChange={(e) => setRemarks(e.target.value)} />
                </div>
              </div>

              {error && <div className="note">{error}</div>}

              <div className="toolbar">
                <button className="btn primary" onClick={pay}>
                  Collect & Print Receipt
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export type { FeePayment };
