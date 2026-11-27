import type { AppData, FeePayment, StudentFeeAccount } from '../types';
import '../fee-receipt.css';

function formatMoney(n: number) {
  return n.toFixed(2);
}

function formatDate(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function receivedLine(payment: FeePayment) {
  const date = formatDate(payment.paymentDate);
  if (payment.paymentMode === 'Cash') {
    return `CASH , Remarks:${payment.remarks || 'Fee collection'} , Date:${date}`;
  }
  return `UTR No:${payment.transactionNumber || '—'} , Remarks:${payment.remarks || payment.paymentMode} , Date:${date}`;
}

function Slip({
  account,
  payment,
  academicYear,
  copyLabel,
}: {
  account: StudentFeeAccount;
  payment: FeePayment;
  academicYear: string;
  copyLabel: string;
}) {
  const rows = payment.allocations
    .map((alloc) => {
      const line = account.lines.find((l) => l.id === alloc.lineId);
      if (!line) return null;
      return {
        particular: line.particular,
        feeAmount: line.feeAmount,
        discount: alloc.discount,
        paidAmount: alloc.amount,
        balance: Math.max(0, line.feeAmount - line.discount - line.paidAmount),
      };
    })
    .filter(Boolean) as Array<{
    particular: string;
    feeAmount: number;
    discount: number;
    paidAmount: number;
    balance: number;
  }>;

  const dueBalance = account.lines.reduce((s, l) => s + l.balance, 0);

  return (
    <div className="bnr-slip">
      <div className="bnr-slip-copy">{copyLabel}</div>
      <div className="bnr-slip-header">
        <div className="bnr-slip-logo">
          <img src={`${import.meta.env.BASE_URL}bnr-logo.png`} alt="BNR Public School" />
        </div>
        <div className="bnr-slip-school">
          <p className="bnr-slip-trust">Sri Jai Maruthi Social Welfare Trust</p>
          <h2 className="bnr-slip-name">BNR Public School</h2>
          <p className="bnr-slip-addr">
            48-51, Babanna Layout, Mallasandra, Bangalore, Karnataka - 560057, INDIA.
          </p>
        </div>
      </div>
      <div className="bnr-slip-title">FEE RECEIPT({academicYear})</div>

      <div className="bnr-slip-meta">
        <div className="row">
          <span className="lab">Transaction ID</span>
          <span className="col">:</span>
          <span className="val">{payment.transactionId}</span>
        </div>
        <div className="row">
          <span className="lab">Transaction Date</span>
          <span className="col">:</span>
          <span className="val">{formatDate(payment.paymentDate)}</span>
        </div>
        <div className="row">
          <span className="lab">Name of the student</span>
          <span className="col">:</span>
          <span className="val">{account.studentName}</span>
        </div>
        <div className="row">
          <span className="lab">Receipt No.</span>
          <span className="col">:</span>
          <span className="val">{payment.receiptNumber}</span>
        </div>
        <div className="row">
          <span className="lab">Father Name</span>
          <span className="col">:</span>
          <span className="val">{account.fatherName}</span>
        </div>
        <div className="row">
          <span className="lab">Admission No</span>
          <span className="col">:</span>
          <span className="val">{account.admissionNumber || '—'}</span>
        </div>
        <div className="row">
          <span className="lab">Parent&apos;s Mobile No</span>
          <span className="col">:</span>
          <span className="val">{account.phone}</span>
        </div>
        <div className="row">
          <span className="lab">Class</span>
          <span className="col">:</span>
          <span className="val">{account.grade}</span>
        </div>
      </div>

      <table className="bnr-fee-table">
        <thead>
          <tr>
            <th style={{ width: '8%' }}>S.no</th>
            <th>Particulars</th>
            <th className="num">Fee Amount</th>
            <th className="num">Discount</th>
            <th className="num">Paid Amount</th>
            <th className="num">Balance</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="center">{i + 1}</td>
              <td>{r.particular}</td>
              <td className="num">{formatMoney(r.feeAmount)}</td>
              <td className="num">{formatMoney(r.discount)}</td>
              <td className="num">{formatMoney(r.paidAmount)}</td>
              <td className="num">{formatMoney(r.balance)}</td>
            </tr>
          ))}
          {rows.length < 3 &&
            Array.from({ length: 3 - rows.length }).map((_, i) => (
              <tr className="empty-row" key={`e${i}`}>
                <td>&nbsp;</td>
                <td />
                <td />
                <td />
                <td />
                <td />
              </tr>
            ))}
        </tbody>
      </table>

      <div className="bnr-slip-bottom">
        <div className="bnr-received">
          <span className="lab">Received by :</span> {receivedLine(payment)}
        </div>
        <div>
          <div className="bnr-totals">
            <div>Total Amount : {formatMoney(payment.totalPaid)}</div>
            <div>Due Balance : {formatMoney(dueBalance)}</div>
          </div>
          <div className="bnr-sign">
            <div className="name">{payment.receivedBy}</div>
            <div className="role">Received By</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FeePaymentReceipt({
  data,
  paymentId,
  onBack,
}: {
  data: AppData;
  paymentId: string;
  onBack: () => void;
}) {
  const payment = data.feePayments.find((p) => p.id === paymentId);
  const account = payment
    ? data.feeAccounts.find((a) => a.id === payment.accountId)
    : undefined;

  if (!payment || !account) {
    return (
      <section>
        <div className="empty">Receipt not found.</div>
        <button className="btn" onClick={onBack}>
          ← Back
        </button>
      </section>
    );
  }

  return (
    <div className="fee-receipt-view">
      <div className="fee-receipt-actions no-print">
        <button type="button" className="btn" onClick={onBack}>
          ← Back
        </button>
        <button type="button" className="btn primary" onClick={() => window.print()}>
          Print Fee Receipt
        </button>
      </div>
      <div className="fee-receipt-page">
        <Slip
          account={account}
          payment={payment}
          academicYear={account.academicYear}
          copyLabel="Student Copy"
        />
        <div className="fee-cut-line">✂ Cut here</div>
        <Slip
          account={account}
          payment={payment}
          academicYear={account.academicYear}
          copyLabel="Office Copy"
        />
      </div>
    </div>
  );
}
