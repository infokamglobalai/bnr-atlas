import type { AppData } from '../types';
import { accountTotals } from '../store';

export function FeesHomePage({
  data,
  onOpen,
}: {
  data: AppData;
  onOpen: (
    page:
      | 'fee-structure'
      | 'fee-plans'
      | 'fee-skus'
      | 'fee-collect'
      | 'promote-students',
  ) => void;
}) {
  const outstanding = data.feeAccounts.reduce(
    (s, a) => s + accountTotals(a).balance,
    0,
  );
  const collected = data.feePayments.reduce((s, p) => s + p.totalPaid, 0);

  return (
    <section>
      <div className="page-head">
        <div>
          <div className="eyebrow">
            AY {data.settings.academicYear} · {data.settings.campus.toUpperCase()}
          </div>
          <h2>Fees & Finance</h2>
          <p>
            Fee structure by grade, dynamic plans, SKU (books/uniform), collection with discount &
            balance, and promote existing students.
          </p>
        </div>
        <button className="btn primary" onClick={() => onOpen('fee-collect')}>
          Collect Fee
        </button>
      </div>

      <div className="kpis">
        <div className="kpi">
          <div className="kpi-top">
            <div className="kpi-label">Collected</div>
            <div className="kpi-ico">₹</div>
          </div>
          <div className="kpi-value">₹{(collected / 1000).toFixed(1)}k</div>
          <div className="kpi-sub">{data.feePayments.length} receipts</div>
        </div>
        <div className="kpi">
          <div className="kpi-top">
            <div className="kpi-label">Pending Balance</div>
            <div className="kpi-ico">!</div>
          </div>
          <div className="kpi-value">₹{(outstanding / 1000).toFixed(1)}k</div>
          <div className="kpi-sub">{data.feeAccounts.length} fee accounts</div>
        </div>
        <div className="kpi">
          <div className="kpi-top">
            <div className="kpi-label">Fee Plans</div>
            <div className="kpi-ico">P</div>
          </div>
          <div className="kpi-value">{data.feePlans.length}</div>
          <div className="kpi-sub">Custom plans · School code {data.settings.schoolCode}</div>
        </div>
      </div>

      <div className="quick" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <button onClick={() => onOpen('fee-structure')}>
          <div className="qico">1</div>
          <div>
            <strong>Fee Structure</strong>
            <span>New admission vs continuing by grade</span>
          </div>
        </button>
        <button onClick={() => onOpen('fee-plans')}>
          <div className="qico">2</div>
          <div>
            <strong>Fee Plans</strong>
            <span>Create your own plan names</span>
          </div>
        </button>
        <button onClick={() => onOpen('fee-skus')}>
          <div className="qico">3</div>
          <div>
            <strong>Books & Uniform SKU</strong>
            <span>School code + SKU codes</span>
          </div>
        </button>
        <button onClick={() => onOpen('fee-collect')}>
          <div className="qico">₹</div>
          <div>
            <strong>Collect Fee</strong>
            <span>Paid · discount · balance · A4 receipt</span>
          </div>
        </button>
        <button onClick={() => onOpen('promote-students')}>
          <div className="qico">↑</div>
          <div>
            <strong>Promote Students</strong>
            <span>Existing students + continuing fees</span>
          </div>
        </button>
      </div>
    </section>
  );
}
