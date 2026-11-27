import type { Application } from './types';
import './fee-receipt.css';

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

function receiptNumber(application: Application) {
  const year = new Date().getFullYear().toString().slice(-2);
  const seq = application.applicationNumber.replace(/\D/g, '').slice(-6) || '000001';
  return `${year}BNR${seq.padStart(6, '0')}`;
}

function transactionId(application: Application) {
  if (application.transactionNumber?.trim()) {
    return application.transactionNumber.trim();
  }
  const stamp = (application.paymentDate || application.createdAt || '')
    .replace(/[-:T.Z]/g, '')
    .slice(0, 14);
  return `S${stamp}${application.applicationNumber.replace(/\D/g, '').slice(-8)}`;
}

function receivedByLine(application: Application) {
  const date = formatDate(application.paymentDate || application.createdAt);
  if (application.paymentMode === 'Cash') {
    return `Received by : CASH , Remarks:Application Fee , Date:${date}`;
  }
  if (application.paymentMode === 'UPI' || application.paymentMode === 'Bank Transfer') {
    const utr = application.transactionNumber?.trim() || '—';
    const mode = application.paymentMode === 'UPI' ? 'UPI' : 'Bank Transfer';
    return `Received by : UTR No:${utr} , Remarks:${mode} , Date:${date}`;
  }
  return `Received by : ${application.paymentMode || 'Pending'} , Date:${date}`;
}

function ReceiptSlip({
  application,
  academicYear,
  copyLabel,
  admissionNumber,
}: {
  application: Application;
  academicYear: string;
  copyLabel: string;
  admissionNumber?: string;
}) {
  const amount = Number(application.feeAmount) || 100;
  const paid = application.feeStatus === 'Paid' ? amount : 0;
  const balance = Math.max(0, amount - paid);
  const yearLabel = academicYear.includes('-')
    ? academicYear
    : `${academicYear}-${Number(academicYear) + 1}`;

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

      <div className="bnr-slip-title">FEE RECEIPT({yearLabel})</div>

      <div className="bnr-slip-meta">
        <div className="row">
          <span className="lab">Transaction ID</span>
          <span className="col">:</span>
          <span className="val">{transactionId(application)}</span>
        </div>
        <div className="row">
          <span className="lab">Transaction Date</span>
          <span className="col">:</span>
          <span className="val">
            {formatDate(application.paymentDate || application.createdAt)}
          </span>
        </div>

        <div className="row">
          <span className="lab">Name of the student</span>
          <span className="col">:</span>
          <span className="val">{application.studentName || '—'}</span>
        </div>
        <div className="row">
          <span className="lab">Receipt No.</span>
          <span className="col">:</span>
          <span className="val">{receiptNumber(application)}</span>
        </div>

        <div className="row">
          <span className="lab">Father Name</span>
          <span className="col">:</span>
          <span className="val">{application.fatherName || '—'}</span>
        </div>
        <div className="row">
          <span className="lab">Admission No</span>
          <span className="col">:</span>
          <span className="val">{admissionNumber || application.applicationNumber}</span>
        </div>

        <div className="row">
          <span className="lab">Parent&apos;s Mobile No</span>
          <span className="col">:</span>
          <span className="val">{application.fatherPhone || '—'}</span>
        </div>
        <div className="row">
          <span className="lab">Class</span>
          <span className="col">:</span>
          <span className="val">{application.applyingGrade}</span>
        </div>
      </div>

      <table className="bnr-fee-table">
        <thead>
          <tr>
            <th style={{ width: '8%' }}>S.no</th>
            <th style={{ width: '40%' }}>Particulars</th>
            <th className="num" style={{ width: '13%' }}>
              Fee Amount
            </th>
            <th className="num" style={{ width: '13%' }}>
              Discount
            </th>
            <th className="num" style={{ width: '13%' }}>
              Paid Amount
            </th>
            <th className="num" style={{ width: '13%' }}>
              Balance
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="center">1</td>
            <td>Application Fee</td>
            <td className="num">{formatMoney(amount)}</td>
            <td className="num">{formatMoney(0)}</td>
            <td className="num">{formatMoney(paid)}</td>
            <td className="num">{formatMoney(balance)}</td>
          </tr>
          <tr className="empty-row">
            <td>&nbsp;</td>
            <td />
            <td />
            <td />
            <td />
            <td />
          </tr>
          <tr className="empty-row">
            <td>&nbsp;</td>
            <td />
            <td />
            <td />
            <td />
            <td />
          </tr>
        </tbody>
      </table>

      <div className="bnr-slip-bottom">
        <div className="bnr-received">
          <span className="lab">Received by :</span> {receivedByLine(application).replace(/^Received by :\s*/, '')}
        </div>
        <div>
          <div className="bnr-totals">
            <div>Total Amount : {formatMoney(paid)}</div>
            <div>Due Balance : {formatMoney(balance)}</div>
          </div>
          <div className="bnr-sign">
            <div className="name">Office Desk</div>
            <div className="role">Received By</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ApplicationFeeReceipt({
  application,
  academicYear,
  admissionNumber,
  onBack,
}: {
  application: Application;
  academicYear: string;
  admissionNumber?: string;
  onBack: () => void;
}) {
  return (
    <div className="fee-receipt-view">
      <div className="fee-receipt-actions no-print">
        <button type="button" className="btn" onClick={onBack}>
          ← Back to Applications
        </button>
        <button type="button" className="btn primary" onClick={() => window.print()}>
          Print Fee Receipt
        </button>
        <button type="button" className="btn" onClick={() => window.print()}>
          Download as PDF
        </button>
      </div>

      <div className="fee-receipt-page">
        <ReceiptSlip
          application={application}
          academicYear={academicYear}
          copyLabel="Student Copy"
          admissionNumber={admissionNumber}
        />
        <div className="fee-cut-line">✂ Cut here</div>
        <ReceiptSlip
          application={application}
          academicYear={academicYear}
          copyLabel="Office Copy"
          admissionNumber={admissionNumber}
        />
      </div>
    </div>
  );
}
