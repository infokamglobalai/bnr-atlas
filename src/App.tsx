import { useEffect, useMemo, useState } from 'react';
import type {
  Admission,
  AdmissionFeePlan,
  AppData,
  Application,
  Enquiry,
  EnquiryStatus,
  Gender,
  Grade,
  Page,
  PaymentMode,
  StudentFeeCategory,
} from './types';
import {
  ADMISSION_FEE_PLANS,
  ENQUIRY_STATUSES,
  GENDERS,
  GRADES,
  PAYMENT_MODES,
} from './types';
import {
  clearAllData,
  confirmAdmission,
  createApplication,
  createEnquiry,
  getFeeStructureForGrade,
  loadData,
  maskAadhaar,
  todayISO,
  updateApplication,
  updateEnquiry,
  updateSettings,
} from './store';
import { OfficialApplicationForm } from './OfficialApplicationForm';
import { ApplicationFeeReceipt } from './ApplicationFeeReceipt';
import { FeesHomePage } from './fees/FeesHomePage';
import { FeeStructurePage } from './fees/FeeStructurePage';
import { FeePlansPage } from './fees/FeePlansPage';
import { FeeSkusPage } from './fees/FeeSkusPage';
import { FeeCollectPage } from './fees/FeeCollectPage';
import { PromoteStudentsPage } from './fees/PromoteStudentsPage';
import { FeePaymentReceipt } from './fees/FeePaymentReceipt';

type Toast = { type: 'ok' | 'error'; message: string } | null;

const emptyEnquiryForm = (academicYear: string) => ({
  studentName: '',
  dateOfBirth: '',
  gender: 'Male' as Gender,
  interestedGrade: 'Grade 1' as Grade,
  fatherName: '',
  motherName: '',
  phone: '',
  alternatePhone: '',
  address: '',
  enquiryDate: todayISO(),
  academicYear,
  previousSchool: '',
  remarks: '',
  status: 'New' as EnquiryStatus,
});

const emptyApplicationForm = (fee: number, academicYear?: string) => ({
  enquiryId: undefined as string | undefined,
  studentName: '',
  dateOfBirth: '',
  gender: 'Male' as Gender,
  applyingGrade: 'Grade 1' as Grade,
  studentPhoto: '',
  fatherName: '',
  motherName: '',
  fatherPhone: '',
  motherPhone: '',
  email: '',
  address: '',
  previousSchoolName: '',
  previousClass: '',
  previousBoard: 'CBSE',
  feeAmount: fee,
  paymentMode: '' as '' | PaymentMode,
  paymentDate: todayISO(),
  transactionNumber: '',
  feePaidNow: false,
  academicYear: academicYear ?? '',
});

function statusTag(status: string) {
  if (['Admitted', 'Application Submitted', 'Ready for Admission', 'Paid'].includes(status)) {
    return 'ok';
  }
  if (['Fee Pending', 'Not Interested'].includes(status)) return 'warn';
  if (status === 'New') return '';
  return 'muted';
}

function readPhoto(file: File | null): Promise<string | undefined> {
  if (!file) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const [page, setPage] = useState<Page>('admissions-home');
  const [toast, setToast] = useState<Toast>(null);
  const [enquiryQuery, setEnquiryQuery] = useState('');
  const [applicationQuery, setApplicationQuery] = useState('');
  const [admissionQuery, setAdmissionQuery] = useState('');
  const [editingEnquiryId, setEditingEnquiryId] = useState<string | null>(null);
  const [editingApplicationId, setEditingApplicationId] = useState<string | null>(null);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);
  const [printTargetId, setPrintTargetId] = useState<string | null>(null);
  const [enquiryForm, setEnquiryForm] = useState(() =>
    emptyEnquiryForm(loadData().settings.academicYear),
  );
  const [applicationForm, setApplicationForm] = useState(() => {
    const d = loadData();
    return emptyApplicationForm(d.settings.applicationFeeAmount, d.settings.academicYear);
  });
  const [admissionForm, setAdmissionForm] = useState({
    admissionDate: todayISO(),
    academicYear: loadData().settings.academicYear,
    confirmedGrade: 'Grade 1' as Grade,
    pen: '',
    aadhaar: '',
    apaarId: '',
    sacsId: '',
    admissionFeePlan: 'Full' as AdmissionFeePlan,
    admissionFeePaymentMode: '' as '' | PaymentMode,
    admissionFeePaymentDate: todayISO(),
    admissionFeeTransactionNumber: '',
    studentCategory: 'new_admission' as StudentFeeCategory,
    transportRequired: false,
    transportFeeAmount: loadData().settings.transportFeeAmount,
    otherActivityFee: 0,
    selectedSkuIds: [] as string[],
  });
  const [feePaymentPrintId, setFeePaymentPrintId] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const notify = (message: string, type: 'ok' | 'error' = 'ok') =>
    setToast({ message, type });

  const selectedApplication = useMemo(
    () => data.applications.find((a) => a.id === selectedApplicationId) ?? null,
    [data.applications, selectedApplicationId],
  );

  const printApplication = useMemo(
    () => data.applications.find((a) => a.id === printTargetId) ?? null,
    [data.applications, printTargetId],
  );

  const printAdmission = useMemo(
    () => data.admissions.find((a) => a.id === printTargetId) ?? null,
    [data.admissions, printTargetId],
  );

  const filteredEnquiries = useMemo(() => {
    const q = enquiryQuery.trim().toLowerCase();
    if (!q) return data.enquiries;
    return data.enquiries.filter(
      (e) =>
        e.studentName.toLowerCase().includes(q) ||
        e.phone.includes(q) ||
        e.alternatePhone.includes(q) ||
        e.enquiryNumber.toLowerCase().includes(q),
    );
  }, [data.enquiries, enquiryQuery]);

  const filteredApplications = useMemo(() => {
    const q = applicationQuery.trim().toLowerCase();
    if (!q) return data.applications;
    return data.applications.filter(
      (a) =>
        a.studentName.toLowerCase().includes(q) ||
        a.applicationNumber.toLowerCase().includes(q) ||
        a.fatherPhone.includes(q) ||
        a.motherPhone.includes(q),
    );
  }, [data.applications, applicationQuery]);

  const admissionMatches = useMemo(() => {
    const q = admissionQuery.trim().toLowerCase();
    if (!q) {
      return data.applications.filter((a) => a.status !== 'Admitted');
    }
    return data.applications.filter(
      (a) =>
        a.applicationNumber.toLowerCase().includes(q) ||
        a.studentName.toLowerCase().includes(q) ||
        a.fatherPhone.includes(q) ||
        a.motherPhone.includes(q),
    );
  }, [data.applications, admissionQuery]);

  const openEnquiryForm = (enquiry?: Enquiry) => {
    if (enquiry) {
      setEditingEnquiryId(enquiry.id);
      setEnquiryForm({
        studentName: enquiry.studentName,
        dateOfBirth: enquiry.dateOfBirth,
        gender: enquiry.gender,
        interestedGrade: enquiry.interestedGrade,
        fatherName: enquiry.fatherName,
        motherName: enquiry.motherName,
        phone: enquiry.phone,
        alternatePhone: enquiry.alternatePhone,
        address: enquiry.address,
        enquiryDate: enquiry.enquiryDate,
        academicYear: enquiry.academicYear,
        previousSchool: enquiry.previousSchool,
        remarks: enquiry.remarks,
        status: enquiry.status,
      });
    } else {
      setEditingEnquiryId(null);
      setEnquiryForm(emptyEnquiryForm(data.settings.academicYear));
    }
    setPage('enquiry-form');
  };

  const openApplicationForm = (application?: Application, fromEnquiry?: Enquiry) => {
    if (application) {
      setEditingApplicationId(application.id);
      setApplicationForm({
        enquiryId: application.enquiryId,
        studentName: application.studentName,
        dateOfBirth: application.dateOfBirth,
        gender: application.gender,
        applyingGrade: application.applyingGrade,
        studentPhoto: application.studentPhoto ?? '',
        fatherName: application.fatherName,
        motherName: application.motherName,
        fatherPhone: application.fatherPhone,
        motherPhone: application.motherPhone,
        email: application.email,
        address: application.address,
        previousSchoolName: application.previousSchoolName,
        previousClass: application.previousClass,
        previousBoard: application.previousBoard,
        feeAmount: application.feeAmount,
        paymentMode: application.paymentMode ?? '',
        paymentDate: application.paymentDate ?? todayISO(),
        transactionNumber: application.transactionNumber ?? '',
        feePaidNow: application.feeStatus === 'Paid',
        academicYear: data.settings.academicYear,
      });
    } else if (fromEnquiry) {
      setEditingApplicationId(null);
      setApplicationForm({
        ...emptyApplicationForm(data.settings.applicationFeeAmount, data.settings.academicYear),
        enquiryId: fromEnquiry.id,
        studentName: fromEnquiry.studentName,
        dateOfBirth: fromEnquiry.dateOfBirth,
        gender: fromEnquiry.gender,
        applyingGrade: fromEnquiry.interestedGrade,
        fatherName: fromEnquiry.fatherName,
        motherName: fromEnquiry.motherName,
        fatherPhone: fromEnquiry.phone,
        motherPhone: fromEnquiry.alternatePhone,
        address: fromEnquiry.address,
        previousSchoolName: fromEnquiry.previousSchool,
      });
    } else {
      setEditingApplicationId(null);
      setApplicationForm(
        emptyApplicationForm(data.settings.applicationFeeAmount, data.settings.academicYear),
      );
    }
    setPage('application-form');
  };

  const saveEnquiry = () => {
    if (!enquiryForm.studentName.trim() || !enquiryForm.phone.trim()) {
      notify('Student name and phone number are required.', 'error');
      return;
    }
    if (editingEnquiryId) {
      const next = updateEnquiry(data, editingEnquiryId, enquiryForm);
      setData(next);
      notify('Enquiry updated.');
    } else {
      const { data: next } = createEnquiry(data, enquiryForm);
      setData(next);
      notify('Enquiry saved.');
    }
    setPage('enquiry-list');
  };

  const saveApplication = async () => {
    if (!applicationForm.studentName.trim() || !applicationForm.fatherPhone.trim()) {
      notify('Student name and father phone are required.', 'error');
      return;
    }

    const feePaid = applicationForm.feePaidNow;
    if (feePaid && !applicationForm.paymentMode) {
      notify('Select payment mode for the fee.', 'error');
      return;
    }
    if (
      feePaid &&
      applicationForm.paymentMode !== 'Cash' &&
      !applicationForm.transactionNumber.trim()
    ) {
      notify('Enter transaction number for UPI / Bank Transfer.', 'error');
      return;
    }

    const payload = {
      enquiryId: applicationForm.enquiryId,
      studentName: applicationForm.studentName.trim(),
      dateOfBirth: applicationForm.dateOfBirth,
      gender: applicationForm.gender,
      applyingGrade: applicationForm.applyingGrade,
      studentPhoto: applicationForm.studentPhoto || undefined,
      fatherName: applicationForm.fatherName.trim(),
      motherName: applicationForm.motherName.trim(),
      fatherPhone: applicationForm.fatherPhone.trim(),
      motherPhone: applicationForm.motherPhone.trim(),
      email: applicationForm.email.trim(),
      address: applicationForm.address.trim(),
      previousSchoolName: applicationForm.previousSchoolName.trim(),
      previousClass: applicationForm.previousClass.trim(),
      previousBoard: applicationForm.previousBoard.trim(),
      feeAmount: Number(applicationForm.feeAmount) || data.settings.applicationFeeAmount,
      paymentMode: feePaid ? (applicationForm.paymentMode as PaymentMode) : undefined,
      paymentDate: feePaid ? applicationForm.paymentDate : undefined,
      transactionNumber: feePaid ? applicationForm.transactionNumber.trim() : undefined,
      feeStatus: (feePaid ? 'Paid' : 'Pending') as 'Paid' | 'Pending',
      status: (feePaid ? 'Ready for Admission' : 'Fee Pending') as Application['status'],
    };

    if (editingApplicationId) {
      const next = updateApplication(data, editingApplicationId, payload);
      setData(next);
      notify('Application updated.');
      setPrintTargetId(editingApplicationId);
    } else {
      const { data: next, application } = createApplication(data, payload);
      setData(next);
      notify(`Application saved as ${application.applicationNumber}.`);
      setPrintTargetId(application.id);
      setEditingApplicationId(application.id);
    }
    setPage('application-list');
  };

  const startAdmission = (application: Application) => {
    if (application.status === 'Admitted') {
      notify('This application is already admitted.', 'error');
      return;
    }
    if (application.feeStatus !== 'Paid') {
      notify('Collect the application fee first.', 'error');
      return;
    }
    setSelectedApplicationId(application.id);
    setAdmissionForm({
      admissionDate: todayISO(),
      academicYear: data.settings.academicYear,
      confirmedGrade: application.applyingGrade,
      pen: '',
      aadhaar: '',
      apaarId: '',
      sacsId: '',
      admissionFeePlan: 'Full',
      admissionFeePaymentMode: '',
      admissionFeePaymentDate: todayISO(),
      admissionFeeTransactionNumber: '',
      studentCategory: 'new_admission',
      transportRequired: false,
      transportFeeAmount: data.settings.transportFeeAmount,
      otherActivityFee: 0,
      selectedSkuIds: [],
    });
    setPage('admission-confirm');
  };

  const feePreviewStructure = getFeeStructureForGrade(
    data,
    admissionForm.confirmedGrade,
    admissionForm.academicYear,
  );
  const tuitionPreview =
    admissionForm.studentCategory === 'new_admission'
      ? feePreviewStructure?.newAdmissionFee ?? data.settings.admissionFeeAmount
      : feePreviewStructure?.continuingFee ?? data.settings.admissionFeeAmount;
  const admissionCollectNow =
    admissionForm.admissionFeePlan === 'Full'
      ? tuitionPreview
      : Math.min(data.settings.admissionFeeTermAmount || Math.round(tuitionPreview / 3), tuitionPreview);
  const admissionBalanceLeft = Math.max(0, tuitionPreview - admissionCollectNow);

  const doConfirmAdmission = () => {
    if (!selectedApplicationId) return;
    if (!admissionForm.admissionFeePaymentMode) {
      notify('Select payment mode for fees collected today.', 'error');
      return;
    }
    const result = confirmAdmission(data, {
      applicationId: selectedApplicationId,
      admissionDate: admissionForm.admissionDate,
      academicYear: admissionForm.academicYear,
      confirmedGrade: admissionForm.confirmedGrade,
      pen: admissionForm.pen,
      aadhaar: admissionForm.aadhaar,
      apaarId: admissionForm.apaarId,
      sacsId: admissionForm.sacsId,
      admissionFeePlan: admissionForm.admissionFeePlan,
      admissionFeePaymentMode: admissionForm.admissionFeePaymentMode,
      admissionFeePaymentDate: admissionForm.admissionFeePaymentDate,
      admissionFeeTransactionNumber: admissionForm.admissionFeeTransactionNumber,
      studentCategory: admissionForm.studentCategory,
      transportRequired: admissionForm.transportRequired,
      transportFeeAmount: admissionForm.transportFeeAmount,
      otherActivityFee: admissionForm.otherActivityFee,
      selectedSkuIds: admissionForm.selectedSkuIds,
      collectTuitionNow: admissionCollectNow,
    });
    if ('error' in result) {
      notify(result.error, 'error');
      return;
    }
    setData(result.data);
    setPrintTargetId(result.admission.id);
    notify(`Admission confirmed: ${result.admission.admissionNumber}. Fee account created.`);
    setPage('print-admission');
  };

  const crumbs = (() => {
    switch (page) {
      case 'dashboard':
        return <>Overview › <b>Dashboard</b></>;
      case 'enquiry-list':
      case 'enquiry-form':
        return <>Admissions › <b>Enquiry</b></>;
      case 'application-list':
      case 'application-form':
      case 'print-application':
      case 'print-fee-receipt':
        return <>Admissions › <b>Application</b></>;
      case 'admission-search':
      case 'admission-confirm':
      case 'print-admission':
        return <>Admissions › <b>Admission</b></>;
      case 'settings':
        return <>Admissions › <b>Settings</b></>;
      case 'fees-home':
      case 'fee-structure':
      case 'fee-plans':
      case 'fee-skus':
      case 'fee-collect':
      case 'fee-receipt-print':
      case 'promote-students':
        return <>Overview › <b>Fees & Finance</b></>;
      default:
        return <>Overview › <b>Admissions</b></>;
    }
  })();

  const activeNav =
    page === 'dashboard'
      ? 'dashboard'
      : page === 'settings'
        ? 'settings'
        : page.startsWith('fee') || page === 'promote-students' || page === 'fees-home'
          ? 'fees'
          : 'admissions';

  const linkedEnquiryNumber = printApplication?.enquiryId
    ? data.enquiries.find((e) => e.id === printApplication.enquiryId)?.enquiryNumber
    : undefined;

  const isPrintPage =
    page === 'print-application' ||
    page === 'print-fee-receipt' ||
    page === 'fee-receipt-print';

  return (
    <div
      className={`app ${isPrintPage ? 'print-mode' : ''} ${
        page === 'print-fee-receipt' || page === 'fee-receipt-print' ? 'print-mode-receipt' : ''
      }`}
    >
      <aside className="sidebar no-print">
        <div className="brand">
          <div className="logo">B</div>
          <div>
            <h1>BNR Atlas</h1>
            <small>SCHOOL OPERATIONS SUITE</small>
          </div>
        </div>
        <div className="chips">
          <div className="chip">AY {data.settings.academicYear.replace('-', '-')}</div>
          <div className="chip">{data.settings.campus}</div>
        </div>
        <nav className="menu">
          <button
            className={activeNav === 'dashboard' ? 'active' : ''}
            onClick={() => setPage('dashboard')}
          >
            <span className="ico">⌂</span> Dashboard
          </button>
          <button
            className={activeNav === 'admissions' ? 'active' : ''}
            onClick={() => setPage('admissions-home')}
          >
            <span className="ico">✎</span> Admissions
          </button>
          <button
            className={activeNav === 'fees' ? 'active' : ''}
            onClick={() => setPage('fees-home')}
          >
            <span className="ico">₹</span> Fees & Finance
          </button>
          <button className="soon" type="button" disabled>
            <span className="ico">👥</span> Students <span className="soon-tag">Soon</span>
          </button>
          <button className="soon" type="button" disabled>
            <span className="ico">◫</span> Expenses <span className="soon-tag">Soon</span>
          </button>
          <button type="button" onClick={() => setPage('fees-home')}>
            <span className="ico">🚌</span> Transport fees
          </button>
          <button type="button" onClick={() => setPage('fee-skus')}>
            <span className="ico">👕</span> Uniforms & Books
          </button>
          <button
            className={activeNav === 'settings' ? 'active' : ''}
            onClick={() => setPage('settings')}
          >
            <span className="ico">⚙</span> Settings
          </button>
        </nav>
        <div className="user-card">
          <div className="avatar">A</div>
          <div>
            <strong>Ms. Anitha R.</strong>
            <span>Office Desk</span>
          </div>
        </div>
      </aside>

      <main className="main">
        <div className="topbar no-print">
          <div className="crumbs">{crumbs}</div>
          <div className="search-box">
            ⌕ Search students, fees… <kbd>Ctrl K</kbd>
          </div>
          <div className="icon-btn">
            🔔<span className="badge-dot">9</span>
          </div>
          <div className="date-pill">
            {new Date().toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </div>
        </div>

        {page === 'dashboard' && (
          <section>
            <div className="page-head">
              <div>
                <div className="eyebrow">
                  AY {data.settings.academicYear} · {data.settings.campus.toUpperCase()}
                </div>
                <h2>Operations Overview</h2>
                <p>Full school dashboard later. Use Admissions to run the complete intake process now.</p>
              </div>
              <button className="btn primary" onClick={() => setPage('admissions-home')}>
                + New Admission
              </button>
            </div>
            <div className="panel coming">
              <div>
                <h3>Admissions is ready</h3>
                <p>Fees, Students, Expenses and other modules will come next.</p>
                <div className="toolbar" style={{ justifyContent: 'center' }}>
                  <button className="btn primary" onClick={() => setPage('admissions-home')}>
                    Open Admissions
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {page === 'admissions-home' && (
          <section>
            <div className="page-head">
              <div>
                <div className="eyebrow">
                  AY {data.settings.academicYear} · {data.settings.campus.toUpperCase()}
                </div>
                <h2>Admissions</h2>
                <p>
                  Parent may enquire first, come later for application, or come straight for
                  admission. Saved records can be found any day later.
                </p>
              </div>
              <div className="toolbar" style={{ marginTop: 0 }}>
                <button className="btn" onClick={() => openApplicationForm()}>
                  Direct Application
                </button>
                <button className="btn primary" onClick={() => openEnquiryForm()}>
                  + New Enquiry
                </button>
              </div>
            </div>

            <div className="status-row">
              <div className="status-pill">Path 1: Enquiry → later Application → later Admission</div>
              <div className="status-pill">Path 2: Direct Application → App fee → Admission fee</div>
              <div className="status-pill">
                App fee ₹{data.settings.applicationFeeAmount} · Admission fee ₹
                {data.settings.admissionFeeAmount}
              </div>
            </div>

            <div className="kpis">
              <div className="kpi">
                <div className="kpi-top">
                  <div className="kpi-label">Total Enquiries</div>
                  <div className="kpi-ico">1</div>
                </div>
                <div className="kpi-value">{data.enquiries.length}</div>
                <div className="kpi-sub">Parents who visited the school</div>
              </div>
              <div className="kpi">
                <div className="kpi-top">
                  <div className="kpi-label">Applications</div>
                  <div className="kpi-ico">2</div>
                </div>
                <div className="kpi-value">{data.applications.length}</div>
                <div className="kpi-sub">Forms filled · fee paid or pending</div>
              </div>
              <div className="kpi">
                <div className="kpi-top">
                  <div className="kpi-label">Admissions Completed</div>
                  <div className="kpi-ico">✓</div>
                </div>
                <div className="kpi-value">{data.admissions.length}</div>
                <div className="kpi-sub">Students confirmed this year</div>
              </div>
            </div>

            <div className="quick">
              <button onClick={() => setPage('enquiry-list')}>
                <div className="qico">+</div>
                <div>
                  <strong>Enquiry</strong>
                  <span>Parent visits school</span>
                </div>
              </button>
              <button onClick={() => setPage('application-list')}>
                <div className="qico">📄</div>
                <div>
                  <strong>Application</strong>
                  <span>Form + ₹{data.settings.applicationFeeAmount} fee</span>
                </div>
              </button>
              <button onClick={() => setPage('admission-search')}>
                <div className="qico">✓</div>
                <div>
                  <strong>Admission</strong>
                  <span>Find old form · collect admission fee</span>
                </div>
              </button>
            </div>

            <div className="two">
              <div className="panel">
                <h3>Recent Enquiries</h3>
                {data.enquiries.length === 0 ? (
                  <div className="empty">No enquiries yet. Click + New Enquiry.</div>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>No.</th>
                        <th>Student</th>
                        <th>Grade</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.enquiries.slice(0, 5).map((e) => (
                        <tr key={e.id}>
                          <td>{e.enquiryNumber}</td>
                          <td>{e.studentName}</td>
                          <td>{e.interestedGrade}</td>
                          <td>
                            <span className={`tag ${statusTag(e.status)}`}>{e.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <div className="panel">
                <h3>Recent Admissions</h3>
                {data.admissions.length === 0 ? (
                  <div className="empty">No admissions completed yet.</div>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>No.</th>
                        <th>Student</th>
                        <th>Grade</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.admissions.slice(0, 5).map((a) => (
                        <tr key={a.id}>
                          <td>{a.admissionNumber}</td>
                          <td>{a.studentName}</td>
                          <td>{a.confirmedGrade}</td>
                          <td>{a.admissionDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </section>
        )}

        {page === 'enquiry-list' && (
          <section>
            <div className="page-head">
              <div>
                <div className="eyebrow">ADMISSIONS</div>
                <h2>Enquiry</h2>
                <p>Search saved enquiries or add a new one when a parent visits.</p>
              </div>
              <div className="toolbar" style={{ marginTop: 0 }}>
                <button className="btn" onClick={() => setPage('admissions-home')}>
                  ← Back
                </button>
                <button className="btn primary" onClick={() => openEnquiryForm()}>
                  Add Enquiry
                </button>
              </div>
            </div>
            <div className="search-row">
              <input
                value={enquiryQuery}
                onChange={(e) => setEnquiryQuery(e.target.value)}
                placeholder="Search by student name or phone number"
              />
              <button className="btn blue" type="button">
                Search
              </button>
            </div>
            <div className="panel">
              {filteredEnquiries.length === 0 ? (
                <div className="empty">No enquiries found.</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Enquiry No.</th>
                      <th>Student</th>
                      <th>Phone</th>
                      <th>Grade</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEnquiries.map((e) => (
                      <tr key={e.id}>
                        <td>{e.enquiryNumber}</td>
                        <td>{e.studentName}</td>
                        <td>{e.phone}</td>
                        <td>{e.interestedGrade}</td>
                        <td>
                          <select
                            value={e.status}
                            onChange={(ev) => {
                              const next = updateEnquiry(data, e.id, {
                                status: ev.target.value as EnquiryStatus,
                              });
                              setData(next);
                            }}
                            disabled={e.status === 'Application Submitted'}
                          >
                            {ENQUIRY_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <div className="toolbar" style={{ marginTop: 0 }}>
                            <button className="btn sm" onClick={() => openEnquiryForm(e)}>
                              Open
                            </button>
                            {e.status !== 'Application Submitted' && (
                              <button
                                className="btn sm primary"
                                onClick={() => openApplicationForm(undefined, e)}
                              >
                                Create Application
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {page === 'enquiry-form' && (
          <section>
            <div className="page-head">
              <div>
                <div className="eyebrow">ADMISSIONS</div>
                <h2>{editingEnquiryId ? 'Edit Enquiry' : 'Add Enquiry'}</h2>
                <p>Fill this when a parent visits for the first time.</p>
              </div>
              <button className="btn" onClick={() => setPage('enquiry-list')}>
                ← Back
              </button>
            </div>
            <div className="panel">
              <div className="form-grid">
                <div className="section">Student Details</div>
                <div className="field">
                  <label>Student Name</label>
                  <input
                    value={enquiryForm.studentName}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, studentName: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    value={enquiryForm.dateOfBirth}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, dateOfBirth: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Gender</label>
                  <select
                    value={enquiryForm.gender}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, gender: e.target.value as Gender })
                    }
                  >
                    {GENDERS.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Interested Grade</label>
                  <select
                    value={enquiryForm.interestedGrade}
                    onChange={(e) =>
                      setEnquiryForm({
                        ...enquiryForm,
                        interestedGrade: e.target.value as Grade,
                      })
                    }
                  >
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div className="section">Parent Details</div>
                <div className="field">
                  <label>Father's Name</label>
                  <input
                    value={enquiryForm.fatherName}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, fatherName: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Mother's Name</label>
                  <input
                    value={enquiryForm.motherName}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, motherName: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Phone Number</label>
                  <input
                    value={enquiryForm.phone}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Alternate Phone Number</label>
                  <input
                    value={enquiryForm.alternatePhone}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, alternatePhone: e.target.value })
                    }
                  />
                </div>
                <div className="field full">
                  <label>Address</label>
                  <textarea
                    value={enquiryForm.address}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, address: e.target.value })
                    }
                  />
                </div>

                <div className="section">Enquiry Details</div>
                <div className="field">
                  <label>Enquiry Date</label>
                  <input
                    type="date"
                    value={enquiryForm.enquiryDate}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, enquiryDate: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Academic Year</label>
                  <input
                    value={enquiryForm.academicYear}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, academicYear: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Previous School (optional)</label>
                  <input
                    value={enquiryForm.previousSchool}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, previousSchool: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Status</label>
                  <select
                    value={enquiryForm.status}
                    onChange={(e) =>
                      setEnquiryForm({
                        ...enquiryForm,
                        status: e.target.value as EnquiryStatus,
                      })
                    }
                  >
                    {ENQUIRY_STATUSES.filter((s) => s !== 'Application Submitted').map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="field full">
                  <label>Remarks</label>
                  <textarea
                    value={enquiryForm.remarks}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, remarks: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="toolbar">
                <button className="btn primary" onClick={saveEnquiry}>
                  Save Enquiry
                </button>
                <button className="btn" onClick={() => window.print()}>
                  Print
                </button>
                <button className="btn" onClick={() => setPage('enquiry-list')}>
                  Cancel
                </button>
                {editingEnquiryId && (
                  <button
                    className="btn ok"
                    onClick={() => {
                      const enquiry = data.enquiries.find((e) => e.id === editingEnquiryId);
                      if (enquiry) openApplicationForm(undefined, enquiry);
                    }}
                  >
                    Create Application
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {page === 'application-list' && (
          <section>
            <div className="page-head">
              <div>
                <div className="eyebrow">ADMISSIONS</div>
                <h2>Application</h2>
                <p>Open a saved application, or create a new one with or without enquiry.</p>
              </div>
              <div className="toolbar" style={{ marginTop: 0 }}>
                <button className="btn" onClick={() => setPage('admissions-home')}>
                  ← Back
                </button>
                <button className="btn primary" onClick={() => openApplicationForm()}>
                  New Application
                </button>
              </div>
            </div>
            <div className="search-row">
              <input
                value={applicationQuery}
                onChange={(e) => setApplicationQuery(e.target.value)}
                placeholder="Search by application number, student name, or phone"
              />
              <button className="btn blue" type="button">
                Search
              </button>
            </div>
            <div className="panel">
              {filteredApplications.length === 0 ? (
                <div className="empty">No applications yet.</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Application No.</th>
                      <th>Student</th>
                      <th>Grade</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApplications.map((a) => (
                      <tr key={a.id}>
                        <td>{a.applicationNumber}</td>
                        <td>{a.studentName}</td>
                        <td>{a.applyingGrade}</td>
                        <td>
                          <span className={`tag ${a.feeStatus === 'Paid' ? 'ok' : 'warn'}`}>
                            {a.feeStatus}
                          </span>
                        </td>
                        <td>
                          <span className={`tag ${statusTag(a.status)}`}>{a.status}</span>
                        </td>
                        <td>
                          <div className="toolbar" style={{ marginTop: 0 }}>
                            <button className="btn sm" onClick={() => openApplicationForm(a)}>
                              Open
                            </button>
                            <button
                              className="btn sm"
                              onClick={() => {
                                setPrintTargetId(a.id);
                                setPage('print-application');
                              }}
                            >
                              Print Form
                            </button>
                            <button
                              className="btn sm"
                              onClick={() => {
                                setPrintTargetId(a.id);
                                setPage('print-fee-receipt');
                              }}
                            >
                              Fee Receipt
                            </button>
                            {a.status !== 'Admitted' && (
                              <button className="btn sm ok" onClick={() => startAdmission(a)}>
                                Admit
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {page === 'application-form' && (
          <section>
            <div className="page-head">
              <div>
                <div className="eyebrow">ADMISSIONS</div>
                <h2>{editingApplicationId ? 'Edit Application' : 'New Application'}</h2>
                <p>
                  {applicationForm.enquiryId
                    ? 'Details copied from enquiry. Collect the application fee.'
                    : 'Direct application without enquiry.'}
                </p>
              </div>
              <button className="btn" onClick={() => setPage('application-list')}>
                ← Back
              </button>
            </div>
            <div className="panel">
              <div className="form-grid">
                <div className="section">Student Details</div>
                <div className="field">
                  <label>Student Name</label>
                  <input
                    value={applicationForm.studentName}
                    onChange={(e) =>
                      setApplicationForm({ ...applicationForm, studentName: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    value={applicationForm.dateOfBirth}
                    onChange={(e) =>
                      setApplicationForm({ ...applicationForm, dateOfBirth: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Gender</label>
                  <select
                    value={applicationForm.gender}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        gender: e.target.value as Gender,
                      })
                    }
                  >
                    {GENDERS.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Applying Grade</label>
                  <select
                    value={applicationForm.applyingGrade}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        applyingGrade: e.target.value as Grade,
                      })
                    }
                  >
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="field full">
                  <label>Student Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const photo = await readPhoto(e.target.files?.[0] ?? null);
                      setApplicationForm({
                        ...applicationForm,
                        studentPhoto: photo ?? '',
                      });
                    }}
                  />
                  {applicationForm.studentPhoto && (
                    <div className="photo" style={{ marginTop: 8, width: 120 }}>
                      <img src={applicationForm.studentPhoto} alt="Student" />
                    </div>
                  )}
                </div>

                <div className="section">Parent Details</div>
                <div className="field">
                  <label>Father's Name</label>
                  <input
                    value={applicationForm.fatherName}
                    onChange={(e) =>
                      setApplicationForm({ ...applicationForm, fatherName: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Mother's Name</label>
                  <input
                    value={applicationForm.motherName}
                    onChange={(e) =>
                      setApplicationForm({ ...applicationForm, motherName: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Father's Phone Number</label>
                  <input
                    value={applicationForm.fatherPhone}
                    onChange={(e) =>
                      setApplicationForm({ ...applicationForm, fatherPhone: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Mother's Phone Number</label>
                  <input
                    value={applicationForm.motherPhone}
                    onChange={(e) =>
                      setApplicationForm({ ...applicationForm, motherPhone: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Email</label>
                  <input
                    value={applicationForm.email}
                    onChange={(e) =>
                      setApplicationForm({ ...applicationForm, email: e.target.value })
                    }
                  />
                </div>
                <div className="field full">
                  <label>Address</label>
                  <textarea
                    value={applicationForm.address}
                    onChange={(e) =>
                      setApplicationForm({ ...applicationForm, address: e.target.value })
                    }
                  />
                </div>

                <div className="section">Previous School Details</div>
                <div className="field">
                  <label>School Name</label>
                  <input
                    value={applicationForm.previousSchoolName}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        previousSchoolName: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label>Previous Class</label>
                  <input
                    value={applicationForm.previousClass}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        previousClass: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label>Previous Board</label>
                  <select
                    value={applicationForm.previousBoard}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        previousBoard: e.target.value,
                      })
                    }
                  >
                    <option>CBSE</option>
                    <option>ICSE</option>
                    <option>State</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="section">
                  Application Fee (₹{data.settings.applicationFeeAmount})
                </div>
                <div className="field">
                  <label>Fee Amount</label>
                  <input
                    type="number"
                    value={applicationForm.feeAmount}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        feeAmount: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label>Collect Fee Now?</label>
                  <select
                    value={applicationForm.feePaidNow ? 'yes' : 'no'}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        feePaidNow: e.target.value === 'yes',
                      })
                    }
                  >
                    <option value="yes">Yes · Mark as Paid</option>
                    <option value="no">No · Keep Pending</option>
                  </select>
                </div>
                <div className="field">
                  <label>Payment Mode</label>
                  <select
                    value={applicationForm.paymentMode}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        paymentMode: e.target.value as '' | PaymentMode,
                      })
                    }
                    disabled={!applicationForm.feePaidNow}
                  >
                    <option value="">Select</option>
                    {PAYMENT_MODES.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Payment Date</label>
                  <input
                    type="date"
                    value={applicationForm.paymentDate}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        paymentDate: e.target.value,
                      })
                    }
                    disabled={!applicationForm.feePaidNow}
                  />
                </div>
                <div className="field">
                  <label>Transaction Number</label>
                  <input
                    value={applicationForm.transactionNumber}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        transactionNumber: e.target.value,
                      })
                    }
                    disabled={
                      !applicationForm.feePaidNow || applicationForm.paymentMode === 'Cash'
                    }
                    placeholder="For UPI / Bank Transfer"
                  />
                </div>
              </div>
              <div className="toolbar">
                <button className="btn primary" onClick={() => void saveApplication()}>
                  Save Application
                </button>
                {editingApplicationId && (
                  <>
                    <button
                      className="btn"
                      onClick={() => {
                        setPrintTargetId(editingApplicationId);
                        setPage('print-application');
                      }}
                    >
                      Print Application
                    </button>
                    <button
                      className="btn"
                      onClick={() => {
                        setPrintTargetId(editingApplicationId);
                        setPage('print-fee-receipt');
                      }}
                    >
                      Print Fee Receipt
                    </button>
                    <button
                      className="btn ok"
                      onClick={() => {
                        const app = data.applications.find((a) => a.id === editingApplicationId);
                        if (app) startAdmission(app);
                      }}
                    >
                      Go to Admission
                    </button>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {page === 'admission-search' && (
          <section>
            <div className="page-head">
              <div>
                <div className="eyebrow">ADMISSIONS</div>
                <h2>Admission</h2>
                <p>
                  Find an application from today or from days ago. Then collect admission fee
                  (full or term-wise) and confirm.
                </p>
              </div>
              <button className="btn" onClick={() => setPage('admissions-home')}>
                ← Back
              </button>
            </div>
            <div className="search-row">
              <input
                value={admissionQuery}
                onChange={(e) => setAdmissionQuery(e.target.value)}
                placeholder="Search by Application Number, Student Name, or Phone"
              />
              <button className="btn blue" type="button">
                Search
              </button>
            </div>
            <div className="panel">
              <h3>Matching Applications</h3>
              {admissionMatches.length === 0 ? (
                <div className="empty">No matching applications.</div>
              ) : (
                <div className="result-list">
                  {admissionMatches.map((a) => (
                    <button
                      key={a.id}
                      className={`result-item ${selectedApplicationId === a.id ? 'active' : ''}`}
                      onClick={() => setSelectedApplicationId(a.id)}
                    >
                      <strong>
                        {a.applicationNumber} · {a.studentName}
                      </strong>
                      <span>
                        {a.applyingGrade} · {a.fatherPhone} · Fee {a.feeStatus} · {a.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {selectedApplication && (
                <>
                  <div className="profile">
                    <div className="photo">
                      {selectedApplication.studentPhoto ? (
                        <img src={selectedApplication.studentPhoto} alt="" />
                      ) : (
                        'Photo'
                      )}
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 10px' }}>
                        {selectedApplication.studentName} · {selectedApplication.applyingGrade}
                      </h3>
                      <div className="kv">
                        <span>Application No.</span>
                        <span>{selectedApplication.applicationNumber}</span>
                        <span>Father</span>
                        <span>{selectedApplication.fatherName}</span>
                        <span>Phone</span>
                        <span>{selectedApplication.fatherPhone}</span>
                        <span>Fee</span>
                        <span>
                          <span
                            className={`tag ${selectedApplication.feeStatus === 'Paid' ? 'ok' : 'warn'}`}
                          >
                            {selectedApplication.feeStatus}
                          </span>
                        </span>
                        <span>Status</span>
                        <span>
                          <span className={`tag ${statusTag(selectedApplication.status)}`}>
                            {selectedApplication.status}
                          </span>
                        </span>
                      </div>
                      <div className="toolbar">
                        <button
                          className="btn primary"
                          onClick={() => startAdmission(selectedApplication)}
                          disabled={selectedApplication.status === 'Admitted'}
                        >
                          Proceed to Admission
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {data.admissions.length > 0 && (
              <div className="panel">
                <h3>Completed Admissions</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Admission No.</th>
                      <th>Student</th>
                      <th>Grade</th>
                      <th>Aadhaar</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.admissions.map((a) => (
                      <tr key={a.id}>
                        <td>{a.admissionNumber}</td>
                        <td>{a.studentName}</td>
                        <td>{a.confirmedGrade}</td>
                        <td>{maskAadhaar(a.aadhaar)}</td>
                        <td>
                          <button
                            className="btn sm"
                            onClick={() => {
                              setPrintTargetId(a.id);
                              setPage('print-admission');
                            }}
                          >
                            Print
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {page === 'admission-confirm' && selectedApplication && (
          <section>
            <div className="page-head">
              <div>
                <div className="eyebrow">ADMISSIONS</div>
                <h2>Confirm Admission</h2>
                <p>Enter IDs, collect admission fee (full or term-wise), then confirm.</p>
              </div>
              <button className="btn" onClick={() => setPage('admission-search')}>
                ← Back
              </button>
            </div>
            <div className="panel">
              <div className="profile">
                <div className="photo">
                  {selectedApplication.studentPhoto ? (
                    <img src={selectedApplication.studentPhoto} alt="" />
                  ) : (
                    'Photo'
                  )}
                </div>
                <div>
                  <h3 style={{ margin: '0 0 10px' }}>
                    {selectedApplication.studentName} · {selectedApplication.applyingGrade}
                  </h3>
                  <div className="kv">
                    <span>Application No.</span>
                    <span>{selectedApplication.applicationNumber}</span>
                    <span>Father / Mother</span>
                    <span>
                      {selectedApplication.fatherName} / {selectedApplication.motherName}
                    </span>
                    <span>Phone</span>
                    <span>
                      {selectedApplication.fatherPhone}
                      {selectedApplication.motherPhone
                        ? ` / ${selectedApplication.motherPhone}`
                        : ''}
                    </span>
                    <span>Address</span>
                    <span>{selectedApplication.address || '—'}</span>
                    <span>Application Fee</span>
                    <span>
                      <span className="tag ok">Paid ₹{selectedApplication.feeAmount}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="note">
                PEN, Aadhaar, APAAR ID and SACS ID are compulsory. Also collect admission fee
                before confirming. Aadhaar is masked in lists after saving.
              </div>

              <div className="form-grid">
                <div className="section">Admission Details</div>
                <div className="field">
                  <label>Admission Date</label>
                  <input
                    type="date"
                    value={admissionForm.admissionDate}
                    onChange={(e) =>
                      setAdmissionForm({ ...admissionForm, admissionDate: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Academic Year</label>
                  <input
                    value={admissionForm.academicYear}
                    onChange={(e) =>
                      setAdmissionForm({ ...admissionForm, academicYear: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Confirmed Grade</label>
                  <select
                    value={admissionForm.confirmedGrade}
                    onChange={(e) =>
                      setAdmissionForm({
                        ...admissionForm,
                        confirmedGrade: e.target.value as Grade,
                      })
                    }
                  >
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>PEN</label>
                  <input
                    value={admissionForm.pen}
                    onChange={(e) => setAdmissionForm({ ...admissionForm, pen: e.target.value })}
                    placeholder="Enter PEN"
                  />
                </div>
                <div className="field">
                  <label>Aadhaar Number</label>
                  <input
                    value={admissionForm.aadhaar}
                    onChange={(e) =>
                      setAdmissionForm({ ...admissionForm, aadhaar: e.target.value })
                    }
                    placeholder="12 digit Aadhaar"
                    maxLength={12}
                  />
                </div>
                <div className="field">
                  <label>APAAR ID</label>
                  <input
                    value={admissionForm.apaarId}
                    onChange={(e) =>
                      setAdmissionForm({ ...admissionForm, apaarId: e.target.value })
                    }
                    placeholder="Enter APAAR ID"
                  />
                </div>
                <div className="field">
                  <label>SACS ID</label>
                  <input
                    value={admissionForm.sacsId}
                    onChange={(e) =>
                      setAdmissionForm({ ...admissionForm, sacsId: e.target.value })
                    }
                    placeholder="Enter SACS ID"
                  />
                </div>

                <div className="section">Student Type & Transport</div>
                <div className="field">
                  <label>Student Type</label>
                  <select
                    value={admissionForm.studentCategory}
                    onChange={(e) =>
                      setAdmissionForm({
                        ...admissionForm,
                        studentCategory: e.target.value as StudentFeeCategory,
                        otherActivityFee:
                          e.target.value === 'continuing' ? 0 : admissionForm.otherActivityFee,
                      })
                    }
                  >
                    <option value="new_admission">New Admission (new joiner)</option>
                    <option value="continuing">
                      Continuing / Promoted (same-class term fees)
                    </option>
                  </select>
                </div>
                <div className="field">
                  <label>Transport Required?</label>
                  <select
                    value={admissionForm.transportRequired ? 'yes' : 'no'}
                    onChange={(e) =>
                      setAdmissionForm({
                        ...admissionForm,
                        transportRequired: e.target.value === 'yes',
                      })
                    }
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes · Collect transport fee separately</option>
                  </select>
                </div>
                <div className="field">
                  <label>Transport Fee (₹)</label>
                  <input
                    type="number"
                    value={admissionForm.transportFeeAmount}
                    onChange={(e) =>
                      setAdmissionForm({
                        ...admissionForm,
                        transportFeeAmount: Number(e.target.value) || 0,
                      })
                    }
                    disabled={!admissionForm.transportRequired}
                  />
                </div>
                <div className="field">
                  <label>Other Activity Fee (₹) — Class I–X new only</label>
                  <input
                    type="number"
                    value={admissionForm.otherActivityFee}
                    onChange={(e) =>
                      setAdmissionForm({
                        ...admissionForm,
                        otherActivityFee: Number(e.target.value) || 0,
                      })
                    }
                    disabled={
                      admissionForm.studentCategory !== 'new_admission' ||
                      !feePreviewStructure?.allowsOtherActivityFee
                    }
                    placeholder="Manual amount"
                  />
                </div>

                <div className="section">Fee Assign (from Fee Structure)</div>
                <div className="field">
                  <label>
                    {admissionForm.studentCategory === 'new_admission'
                      ? `New Admission Fee (${admissionForm.academicYear})`
                      : `Continuing / Same Class Fees (${admissionForm.academicYear})`}
                  </label>
                  <input value={`₹${tuitionPreview}`} disabled />
                </div>
                <div className="field">
                  <label>Co-curricular ({admissionForm.academicYear})</label>
                  <input
                    value={`₹${feePreviewStructure?.coCurricularFee ?? 0}`}
                    disabled
                  />
                </div>
                <div className="field">
                  <label>Pay Tuition How?</label>
                  <select
                    value={admissionForm.admissionFeePlan}
                    onChange={(e) =>
                      setAdmissionForm({
                        ...admissionForm,
                        admissionFeePlan: e.target.value as AdmissionFeePlan,
                      })
                    }
                  >
                    {ADMISSION_FEE_PLANS.map((p) => (
                      <option key={p} value={p}>
                        {p === 'Full'
                          ? `Full tuition now (₹${tuitionPreview})`
                          : `Term-wise (₹${admissionCollectNow} now)`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Collect Tuition Now</label>
                  <input value={`₹${admissionCollectNow}`} disabled />
                </div>
                <div className="field">
                  <label>Tuition Balance Left</label>
                  <input
                    value={
                      admissionBalanceLeft > 0
                        ? `₹${admissionBalanceLeft}`
                        : '₹0 · Fully paid'
                    }
                    disabled
                  />
                </div>
                <div className="field full">
                  <label>Books / Uniform SKU (optional)</label>
                  <div className="checks" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {data.skuItems
                      .filter(
                        (s) =>
                          s.active &&
                          (!s.grade || s.grade === admissionForm.confirmedGrade),
                      )
                      .map((s) => {
                        const checked = admissionForm.selectedSkuIds.includes(s.id);
                        return (
                          <label key={s.id} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                setAdmissionForm({
                                  ...admissionForm,
                                  selectedSkuIds: checked
                                    ? admissionForm.selectedSkuIds.filter((id) => id !== s.id)
                                    : [...admissionForm.selectedSkuIds, s.id],
                                });
                              }}
                            />
                            {s.skuCode} · {s.name} (₹{s.amount})
                          </label>
                        );
                      })}
                    {data.skuItems.filter(
                      (s) =>
                        s.active &&
                        (!s.grade || s.grade === admissionForm.confirmedGrade),
                    ).length === 0 && (
                      <span style={{ color: 'var(--muted)' }}>
                        No SKUs for this grade. Add under Fees → Books & Uniform.
                      </span>
                    )}
                  </div>
                </div>
                <div className="field">
                  <label>Payment Mode (today)</label>
                  <select
                    value={admissionForm.admissionFeePaymentMode}
                    onChange={(e) =>
                      setAdmissionForm({
                        ...admissionForm,
                        admissionFeePaymentMode: e.target.value as '' | PaymentMode,
                      })
                    }
                  >
                    <option value="">Select</option>
                    {PAYMENT_MODES.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Payment Date</label>
                  <input
                    type="date"
                    value={admissionForm.admissionFeePaymentDate}
                    onChange={(e) =>
                      setAdmissionForm({
                        ...admissionForm,
                        admissionFeePaymentDate: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label>UTR / Transaction Number</label>
                  <input
                    value={admissionForm.admissionFeeTransactionNumber}
                    onChange={(e) =>
                      setAdmissionForm({
                        ...admissionForm,
                        admissionFeeTransactionNumber: e.target.value,
                      })
                    }
                    disabled={admissionForm.admissionFeePaymentMode === 'Cash'}
                    placeholder="For UPI / Bank Transfer"
                  />
                </div>
              </div>

              <div className="toolbar">
                <button className="btn primary" onClick={doConfirmAdmission}>
                  Confirm Admission
                </button>
              </div>
            </div>
          </section>
        )}

        {page === 'settings' && (
          <section>
            <div className="page-head">
              <div>
                <div className="eyebrow">ADMISSIONS</div>
                <h2>Settings</h2>
                <p>Change application fee, admission fee, and school details.</p>
              </div>
              <button className="btn" onClick={() => setPage('admissions-home')}>
                ← Back
              </button>
            </div>
            <div className="panel">
              <div className="form-grid">
                <div className="section">School</div>
                <div className="field">
                  <label>School Name</label>
                  <input
                    value={data.settings.schoolName}
                    onChange={(e) =>
                      setData(updateSettings(data, { schoolName: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label>Academic Year</label>
                  <input
                    value={data.settings.academicYear}
                    onChange={(e) =>
                      setData(updateSettings(data, { academicYear: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label>Campus</label>
                  <input
                    value={data.settings.campus}
                    onChange={(e) =>
                      setData(updateSettings(data, { campus: e.target.value }))
                    }
                  />
                </div>
                <div className="section">Fees</div>
                <div className="field">
                  <label>School Code</label>
                  <input
                    value={data.settings.schoolCode}
                    onChange={(e) =>
                      setData(updateSettings(data, { schoolCode: e.target.value.toUpperCase() }))
                    }
                  />
                </div>
                <div className="field">
                  <label>Application Fee (₹)</label>
                  <input
                    type="number"
                    value={data.settings.applicationFeeAmount}
                    onChange={(e) =>
                      setData(
                        updateSettings(data, {
                          applicationFeeAmount: Number(e.target.value) || 0,
                        }),
                      )
                    }
                  />
                </div>
                <div className="field">
                  <label>Default Transport Fee (₹)</label>
                  <input
                    type="number"
                    value={data.settings.transportFeeAmount}
                    onChange={(e) =>
                      setData(
                        updateSettings(data, {
                          transportFeeAmount: Number(e.target.value) || 0,
                        }),
                      )
                    }
                  />
                </div>
                <div className="field">
                  <label>Fallback Admission Fee (₹)</label>
                  <input
                    type="number"
                    value={data.settings.admissionFeeAmount}
                    onChange={(e) =>
                      setData(
                        updateSettings(data, {
                          admissionFeeAmount: Number(e.target.value) || 0,
                        }),
                      )
                    }
                  />
                </div>
                <div className="field">
                  <label>Term Amount Fallback (₹)</label>
                  <input
                    type="number"
                    value={data.settings.admissionFeeTermAmount}
                    onChange={(e) =>
                      setData(
                        updateSettings(data, {
                          admissionFeeTermAmount: Number(e.target.value) || 0,
                        }),
                      )
                    }
                  />
                </div>
                <div className="field">
                  <label>Number of Terms</label>
                  <input
                    type="number"
                    min={1}
                    value={data.settings.admissionTerms}
                    onChange={(e) =>
                      setData(
                        updateSettings(data, {
                          admissionTerms: Math.max(1, Number(e.target.value) || 1),
                        }),
                      )
                    }
                  />
                </div>
              </div>
              <div className="toolbar">
                <button
                  className="btn danger"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Clear all enquiries, applications and admissions from this computer?',
                      )
                    ) {
                      setData(clearAllData());
                      notify('All admission data cleared.');
                      setPage('admissions-home');
                    }
                  }}
                >
                  Clear All Saved Data
                </button>
              </div>
            </div>
          </section>
        )}

        {page === 'print-application' && printApplication && (
          <OfficialApplicationForm
            application={printApplication}
            academicYear={data.settings.academicYear}
            enquiryNumber={linkedEnquiryNumber}
            onBack={() => setPage('application-list')}
          />
        )}

        {page === 'print-fee-receipt' && printApplication && (
          <ApplicationFeeReceipt
            application={printApplication}
            academicYear={data.settings.academicYear}
            admissionNumber={
              data.admissions.find((a) => a.applicationId === printApplication.id)
                ?.admissionNumber
            }
            onBack={() => setPage('application-list')}
          />
        )}

        {page === 'print-admission' && printAdmission && (
          <PrintAdmission
            schoolName={data.settings.schoolName}
            admission={printAdmission}
            onBack={() => setPage('admission-search')}
          />
        )}

        {page === 'fees-home' && (
          <FeesHomePage data={data} onOpen={(p) => setPage(p)} />
        )}

        {page === 'fee-structure' && (
          <FeeStructurePage
            data={data}
            setData={setData}
            onBack={() => setPage('fees-home')}
          />
        )}

        {page === 'fee-plans' && (
          <FeePlansPage data={data} setData={setData} onBack={() => setPage('fees-home')} />
        )}

        {page === 'fee-skus' && (
          <FeeSkusPage data={data} setData={setData} onBack={() => setPage('fees-home')} />
        )}

        {page === 'fee-collect' && (
          <FeeCollectPage
            data={data}
            setData={setData}
            onBack={() => setPage('fees-home')}
            onPrintReceipt={(paymentId) => {
              setFeePaymentPrintId(paymentId);
              setPage('fee-receipt-print');
            }}
          />
        )}

        {page === 'promote-students' && (
          <PromoteStudentsPage
            data={data}
            setData={setData}
            onBack={() => setPage('fees-home')}
            onOpenFees={() => setPage('fee-collect')}
          />
        )}

        {page === 'fee-receipt-print' && feePaymentPrintId && (
          <FeePaymentReceipt
            data={data}
            paymentId={feePaymentPrintId}
            onBack={() => setPage('fee-collect')}
          />
        )}
      </main>

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}

function PrintAdmission({
  schoolName,
  admission,
  onBack,
}: {
  schoolName: string;
  admission: Admission;
  onBack: () => void;
}) {
  return (
    <section>
      <div className="page-head no-print">
        <div>
          <div className="eyebrow">PRINT</div>
          <h2>Admission Confirmation</h2>
        </div>
        <div className="toolbar" style={{ marginTop: 0 }}>
          <button className="btn" onClick={onBack}>
            ← Back
          </button>
          <button className="btn primary" onClick={() => window.print()}>
            Print
          </button>
        </div>
      </div>
      <div className="print-sheet">
        <div className="print-header">
          <h2>{schoolName.toUpperCase()}</h2>
          <div>Admission Confirmation</div>
          <div style={{ marginTop: 8 }}>
            <strong>Admission No:</strong> {admission.admissionNumber}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 16 }}>
          <div className="kv">
            <span>Student Name</span>
            <span>{admission.studentName}</span>
            <span>Date of Birth</span>
            <span>{admission.dateOfBirth || '—'}</span>
            <span>Gender</span>
            <span>{admission.gender}</span>
            <span>Confirmed Grade</span>
            <span>{admission.confirmedGrade}</span>
            <span>Admission Date</span>
            <span>{admission.admissionDate}</span>
            <span>Academic Year</span>
            <span>{admission.academicYear}</span>
            <span>Father / Mother</span>
            <span>
              {admission.fatherName} / {admission.motherName}
            </span>
            <span>Phone</span>
            <span>
              {admission.fatherPhone}
              {admission.motherPhone ? ` / ${admission.motherPhone}` : ''}
            </span>
            <span>Address</span>
            <span>{admission.address || '—'}</span>
            <span>PEN</span>
            <span>{admission.pen}</span>
            <span>Aadhaar</span>
            <span>{maskAadhaar(admission.aadhaar)}</span>
            <span>APAAR ID</span>
            <span>{admission.apaarId}</span>
            <span>SACS ID</span>
            <span>{admission.sacsId}</span>
            <span>Admission Fee Plan</span>
            <span>{admission.admissionFeePlan ?? '—'}</span>
            <span>Fee Total</span>
            <span>₹{admission.admissionFeeTotal ?? '—'}</span>
            <span>Paid Today</span>
            <span>
              ₹{admission.admissionFeePaidNow ?? '—'} · {admission.admissionFeePaymentMode ?? '—'}
            </span>
            <span>Balance Left</span>
            <span>
              ₹{admission.admissionFeeBalance ?? 0}
              {admission.admissionFeePlan === 'Term-wise'
                ? ` · Term ${admission.termsPaid}/${admission.termsTotal}`
                : ''}
            </span>
          </div>
          <div className="photo">
            {admission.studentPhoto ? <img src={admission.studentPhoto} alt="" /> : 'Photo'}
          </div>
        </div>
        <div className="sig-row">
          <div className="sig">Parent Signature</div>
          <div className="sig">Principal / Office</div>
        </div>
      </div>
    </section>
  );
}
