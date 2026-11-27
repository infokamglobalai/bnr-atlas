import type {
  Admission,
  AdmissionFeePlan,
  AppData,
  Application,
  FeeChargeLine,
  FeePayment,
  FeePlan,
  FeeStructureRow,
  Grade,
  Enquiry,
  EnquiryStatus,
  PaymentMode,
  Settings,
  SkuItem,
  StudentFeeAccount,
  StudentFeeCategory,
} from './types';
import { defaultFeeStructures, defaultSkuItems } from './fees/defaults';

const STORAGE_KEY = 'bnr-atlas-admission-v2';
const LEGACY_KEY = 'bnr-atlas-admission-v1';

const defaultSettings: Settings = {
  applicationFeeAmount: 100,
  admissionFeeAmount: 25000,
  admissionFeeTermAmount: 10000,
  admissionTerms: 3,
  transportFeeAmount: 15000,
  schoolCode: 'BNR',
  schoolName: 'BNR Public School',
  academicYear: '2026-2027',
  campus: 'Main Campus',
};

function emptyData(): AppData {
  const settings = { ...defaultSettings };
  return {
    enquiries: [],
    applications: [],
    admissions: [],
    feeStructures: defaultFeeStructures(settings.academicYear),
    feePlans: [],
    skuItems: defaultSkuItems(settings.schoolCode),
    feeAccounts: [],
    feePayments: [],
    settings,
    counters: {
      enquiry: 0,
      application: 0,
      admission: 0,
      feeReceipt: 0,
      sku: 0,
      feePlan: 0,
    },
  };
}

function yearTag(academicYear: string) {
  const match = academicYear.match(/(\d{4})/);
  return match ? match[1] : String(new Date().getFullYear());
}

function pad(n: number) {
  return String(n).padStart(4, '0');
}

function migrate(raw: Partial<AppData>): AppData {
  const base = emptyData();
  const settings = { ...defaultSettings, ...raw.settings };
  const feeStructures =
    raw.feeStructures && raw.feeStructures.length > 0
      ? raw.feeStructures
      : defaultFeeStructures(settings.academicYear);
  const skuItems =
    raw.skuItems && raw.skuItems.length > 0
      ? raw.skuItems
      : defaultSkuItems(settings.schoolCode);

  return {
    ...base,
    ...raw,
    settings,
    feeStructures,
    skuItems,
    feePlans: raw.feePlans ?? [],
    feeAccounts: raw.feeAccounts ?? [],
    feePayments: raw.feePayments ?? [],
    enquiries: raw.enquiries ?? [],
    applications: raw.applications ?? [],
    admissions: (raw.admissions ?? []).map((a) => ({
      ...a,
      studentCategory: a.studentCategory ?? ('new_admission' as StudentFeeCategory),
      transportRequired: a.transportRequired ?? false,
      transportFeeAmount: a.transportFeeAmount ?? 0,
      otherActivityFee: a.otherActivityFee ?? 0,
      selectedSkuIds: a.selectedSkuIds ?? [],
    })),
    counters: { ...base.counters, ...raw.counters },
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return emptyData();
    return migrate(JSON.parse(raw) as Partial<AppData>);
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function uid(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function nextEnquiryNumber(data: AppData) {
  const n = data.counters.enquiry + 1;
  return {
    number: `ENQ-${yearTag(data.settings.academicYear)}-${pad(n)}`,
    counter: n,
  };
}

export function nextApplicationNumber(data: AppData) {
  const n = data.counters.application + 1;
  return {
    number: `APP-${yearTag(data.settings.academicYear)}-${pad(n)}`,
    counter: n,
  };
}

export function nextAdmissionNumber(data: AppData) {
  const n = data.counters.admission + 1;
  return {
    number: `ADM-${yearTag(data.settings.academicYear)}-${pad(n)}`,
    counter: n,
  };
}

export function nextFeeReceiptNumber(data: AppData) {
  const n = data.counters.feeReceipt + 1;
  const year = yearTag(data.settings.academicYear).slice(-2);
  return {
    number: `${year}${data.settings.schoolCode}${String(n).padStart(6, '0')}`,
    counter: n,
  };
}

export function createEnquiry(
  data: AppData,
  input: Omit<Enquiry, 'id' | 'enquiryNumber' | 'createdAt' | 'status'> & {
    status?: EnquiryStatus;
  },
): { data: AppData; enquiry: Enquiry } {
  const { number, counter } = nextEnquiryNumber(data);
  const enquiry: Enquiry = {
    ...input,
    id: uid('enq'),
    enquiryNumber: number,
    status: input.status ?? 'New',
    createdAt: new Date().toISOString(),
  };
  const next: AppData = {
    ...data,
    enquiries: [enquiry, ...data.enquiries],
    counters: { ...data.counters, enquiry: counter },
  };
  saveData(next);
  return { data: next, enquiry };
}

export function updateEnquiry(
  data: AppData,
  id: string,
  patch: Partial<Enquiry>,
): AppData {
  const next: AppData = {
    ...data,
    enquiries: data.enquiries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
  };
  saveData(next);
  return next;
}

export function createApplication(
  data: AppData,
  input: Omit<
    Application,
    'id' | 'applicationNumber' | 'createdAt' | 'feeAmount' | 'feeStatus' | 'status'
  > & {
    feeAmount?: number;
    feeStatus?: 'Paid' | 'Pending';
    status?: Application['status'];
    paymentMode?: Application['paymentMode'];
    paymentDate?: string;
    transactionNumber?: string;
  },
): { data: AppData; application: Application } {
  const { number, counter } = nextApplicationNumber(data);
  const feeAmount = input.feeAmount ?? data.settings.applicationFeeAmount;
  const feeStatus = input.feeStatus ?? (input.paymentMode ? 'Paid' : 'Pending');
  const status =
    input.status ??
    (feeStatus === 'Paid' ? 'Ready for Admission' : 'Fee Pending');

  const application: Application = {
    ...input,
    id: uid('app'),
    applicationNumber: number,
    feeAmount,
    feeStatus,
    status,
    createdAt: new Date().toISOString(),
  };

  let enquiries = data.enquiries;
  if (application.enquiryId) {
    enquiries = enquiries.map((e) =>
      e.id === application.enquiryId
        ? { ...e, status: 'Application Submitted' as const }
        : e,
    );
  }

  const next: AppData = {
    ...data,
    enquiries,
    applications: [application, ...data.applications],
    counters: { ...data.counters, application: counter },
  };
  saveData(next);
  return { data: next, application };
}

export function updateApplication(
  data: AppData,
  id: string,
  patch: Partial<Application>,
): AppData {
  const next: AppData = {
    ...data,
    applications: data.applications.map((a) => {
      if (a.id !== id) return a;
      const updated = { ...a, ...patch };
      if (patch.feeStatus === 'Paid' && updated.status === 'Fee Pending') {
        updated.status = 'Ready for Admission';
      }
      if (patch.feeStatus === 'Pending' && updated.status === 'Ready for Admission') {
        updated.status = 'Fee Pending';
      }
      return updated;
    }),
  };
  saveData(next);
  return next;
}

export function getFeeStructureForGrade(
  data: AppData,
  grade: Grade,
  academicYear?: string,
): FeeStructureRow | undefined {
  const year = academicYear ?? data.settings.academicYear;
  return (
    data.feeStructures.find((r) => r.grade === grade && r.academicYear === year) ??
    data.feeStructures.find((r) => r.grade === grade)
  );
}

export function buildAdmissionFeeLines(input: {
  data: AppData;
  grade: Grade;
  academicYear: string;
  studentCategory: StudentFeeCategory;
  otherActivityFee: number;
  transportRequired: boolean;
  transportFeeAmount: number;
  selectedSkuIds: string[];
}): FeeChargeLine[] {
  const { data, grade, academicYear, studentCategory } = input;
  const structure = getFeeStructureForGrade(data, grade, academicYear);
  const lines: FeeChargeLine[] = [];

  const tuition =
    studentCategory === 'new_admission'
      ? structure?.newAdmissionFee ?? data.settings.admissionFeeAmount
      : structure?.continuingFee ?? data.settings.admissionFeeAmount;

  lines.push({
    id: uid('line'),
    kind: 'tuition',
    particular:
      studentCategory === 'new_admission'
        ? `New Admission Fee (${academicYear})`
        : `Continuing / Same Class Term Fees (${academicYear})`,
    feeAmount: tuition,
    discount: 0,
    paidAmount: 0,
    balance: tuition,
    academicYear,
  });

  const co = structure?.coCurricularFee ?? 0;
  if (co > 0) {
    lines.push({
      id: uid('line'),
      kind: 'co_curricular',
      particular: `Co-curricular Activity (${academicYear})`,
      feeAmount: co,
      discount: 0,
      paidAmount: 0,
      balance: co,
      academicYear,
    });
  }

  if (
    studentCategory === 'new_admission' &&
    structure?.allowsOtherActivityFee &&
    input.otherActivityFee > 0
  ) {
    lines.push({
      id: uid('line'),
      kind: 'other_activity',
      particular: `Other Activity Fees (${academicYear}) – New Admission`,
      feeAmount: input.otherActivityFee,
      discount: 0,
      paidAmount: 0,
      balance: input.otherActivityFee,
      academicYear,
    });
  }

  if (input.transportRequired && input.transportFeeAmount > 0) {
    lines.push({
      id: uid('line'),
      kind: 'transport',
      particular: `Transport Fees (${academicYear})`,
      feeAmount: input.transportFeeAmount,
      discount: 0,
      paidAmount: 0,
      balance: input.transportFeeAmount,
      academicYear,
    });
  }

  for (const skuId of input.selectedSkuIds) {
    const sku = data.skuItems.find((s) => s.id === skuId && s.active);
    if (!sku) continue;
    lines.push({
      id: uid('line'),
      kind: 'sku',
      particular: `${sku.category}: ${sku.name} [${sku.skuCode}]`,
      feeAmount: sku.amount,
      discount: 0,
      paidAmount: 0,
      balance: sku.amount,
      academicYear,
    });
  }

  return lines;
}

export function confirmAdmission(
  data: AppData,
  input: {
    applicationId: string;
    admissionDate: string;
    academicYear: string;
    confirmedGrade: Application['applyingGrade'];
    pen: string;
    aadhaar: string;
    apaarId: string;
    sacsId: string;
    admissionFeePlan: AdmissionFeePlan;
    admissionFeePaymentMode: PaymentMode;
    admissionFeePaymentDate: string;
    admissionFeeTransactionNumber?: string;
    studentCategory: StudentFeeCategory;
    transportRequired: boolean;
    transportFeeAmount: number;
    otherActivityFee: number;
    selectedSkuIds: string[];
    /** Amount collected now toward tuition (full or term) */
    collectTuitionNow: number;
  },
): { data: AppData; admission: Admission; account: StudentFeeAccount } | { error: string } {
  const application = data.applications.find((a) => a.id === input.applicationId);
  if (!application) return { error: 'Application not found.' };
  if (application.status === 'Admitted') {
    return { error: 'This application is already admitted.' };
  }
  if (data.admissions.some((a) => a.applicationId === input.applicationId)) {
    return { error: 'This application is already admitted.' };
  }
  if (application.feeStatus !== 'Paid') {
    return { error: 'Collect the application fee first, then do admission.' };
  }

  const pen = input.pen.trim();
  const aadhaar = input.aadhaar.replace(/\s/g, '');
  const apaarId = input.apaarId.trim();
  const sacsId = input.sacsId.trim();

  if (!pen || !aadhaar || !apaarId || !sacsId) {
    return { error: 'PEN, Aadhaar, APAAR ID and SACS ID are all required.' };
  }
  if (!/^\d{12}$/.test(aadhaar)) {
    return { error: 'Aadhaar number must be 12 digits.' };
  }
  if (!input.admissionFeePaymentMode) {
    return { error: 'Select payment mode for fees collected today.' };
  }
  if (
    input.admissionFeePaymentMode !== 'Cash' &&
    !input.admissionFeeTransactionNumber?.trim()
  ) {
    return { error: 'Enter transaction / UTR number for UPI / Bank Transfer.' };
  }

  const lines = buildAdmissionFeeLines({
    data,
    grade: input.confirmedGrade,
    academicYear: input.academicYear,
    studentCategory: input.studentCategory,
    otherActivityFee: input.otherActivityFee,
    transportRequired: input.transportRequired,
    transportFeeAmount: input.transportFeeAmount,
    selectedSkuIds: input.selectedSkuIds,
  });

  const tuitionLine = lines.find((l) => l.kind === 'tuition');
  const tuitionTotal = tuitionLine?.feeAmount ?? 0;
  const collectNow = Math.min(
    Math.max(0, input.collectTuitionNow),
    tuitionTotal,
  );

  if (tuitionLine) {
    tuitionLine.paidAmount = collectNow;
    tuitionLine.balance = Math.max(0, tuitionLine.feeAmount - collectNow);
  }

  const totalAssigned = lines.reduce((s, l) => s + l.feeAmount, 0);
  const totalPaid = lines.reduce((s, l) => s + l.paidAmount, 0);
  const totalBalance = lines.reduce((s, l) => s + l.balance, 0);

  const { number, counter } = nextAdmissionNumber(data);
  const accountId = uid('feeacc');
  const admissionId = uid('adm');

  const account: StudentFeeAccount = {
    id: accountId,
    admissionId,
    applicationId: application.id,
    admissionNumber: number,
    applicationNumber: application.applicationNumber,
    studentName: application.studentName,
    fatherName: application.fatherName,
    phone: application.fatherPhone,
    grade: input.confirmedGrade,
    academicYear: input.academicYear,
    studentCategory: input.studentCategory,
    transportRequired: input.transportRequired,
    lines,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const termsTotal = Math.max(1, data.settings.admissionTerms);
  const admission: Admission = {
    id: admissionId,
    admissionNumber: number,
    applicationId: application.id,
    admissionDate: input.admissionDate,
    academicYear: input.academicYear,
    confirmedGrade: input.confirmedGrade,
    pen,
    aadhaar,
    apaarId,
    sacsId,
    studentName: application.studentName,
    dateOfBirth: application.dateOfBirth,
    gender: application.gender,
    fatherName: application.fatherName,
    motherName: application.motherName,
    fatherPhone: application.fatherPhone,
    motherPhone: application.motherPhone,
    email: application.email,
    address: application.address,
    studentPhoto: application.studentPhoto,
    admissionFeeTotal: totalAssigned,
    admissionFeePlan: input.admissionFeePlan,
    admissionFeePaidNow: totalPaid,
    admissionFeeBalance: totalBalance,
    termsTotal,
    termsPaid: collectNow >= tuitionTotal ? termsTotal : 1,
    admissionFeePaymentMode: input.admissionFeePaymentMode,
    admissionFeePaymentDate: input.admissionFeePaymentDate,
    admissionFeeTransactionNumber: input.admissionFeeTransactionNumber?.trim() || undefined,
    studentCategory: input.studentCategory,
    transportRequired: input.transportRequired,
    transportFeeAmount: input.transportRequired ? input.transportFeeAmount : 0,
    otherActivityFee: input.otherActivityFee,
    selectedSkuIds: input.selectedSkuIds,
    feeAccountId: accountId,
    createdAt: new Date().toISOString(),
  };

  let feePayments = data.feePayments;
  let feeReceiptCounter = data.counters.feeReceipt;
  if (collectNow > 0 && tuitionLine) {
    const receipt = nextFeeReceiptNumber({
      ...data,
      counters: { ...data.counters, feeReceipt: feeReceiptCounter },
    });
    feeReceiptCounter = receipt.counter;
    const payment: FeePayment = {
      id: uid('feepay'),
      accountId,
      receiptNumber: receipt.number,
      transactionId: `S${Date.now()}`,
      paymentDate: input.admissionFeePaymentDate,
      paymentMode: input.admissionFeePaymentMode,
      transactionNumber: input.admissionFeeTransactionNumber?.trim(),
      remarks:
        input.studentCategory === 'new_admission'
          ? 'New Admission Fee'
          : 'Continuing student fee',
      receivedBy: 'Office Desk',
      allocations: [{ lineId: tuitionLine.id, amount: collectNow, discount: 0 }],
      totalPaid: collectNow,
      totalDiscount: 0,
      createdAt: new Date().toISOString(),
    };
    feePayments = [payment, ...feePayments];
  }

  const next: AppData = {
    ...data,
    applications: data.applications.map((a) =>
      a.id === application.id ? { ...a, status: 'Admitted' as const } : a,
    ),
    admissions: [admission, ...data.admissions],
    feeAccounts: [account, ...data.feeAccounts],
    feePayments,
    counters: {
      ...data.counters,
      admission: counter,
      feeReceipt: feeReceiptCounter,
    },
  };
  saveData(next);
  return { data: next, admission, account };
}

/** Promote / assign fees for an already admitted continuing student */
export function assignContinuingFees(
  data: AppData,
  input: {
    admissionId: string;
    toGrade: Grade;
    academicYear: string;
    transportRequired: boolean;
    transportFeeAmount: number;
  },
): { data: AppData; account: StudentFeeAccount } | { error: string } {
  const admission = data.admissions.find((a) => a.id === input.admissionId);
  if (!admission) return { error: 'Admission not found.' };

  const lines = buildAdmissionFeeLines({
    data,
    grade: input.toGrade,
    academicYear: input.academicYear,
    studentCategory: 'continuing',
    otherActivityFee: 0,
    transportRequired: input.transportRequired,
    transportFeeAmount: input.transportFeeAmount,
    selectedSkuIds: [],
  });

  const account: StudentFeeAccount = {
    id: uid('feeacc'),
    admissionId: admission.id,
    applicationId: admission.applicationId,
    admissionNumber: admission.admissionNumber,
    studentName: admission.studentName,
    fatherName: admission.fatherName,
    phone: admission.fatherPhone,
    grade: input.toGrade,
    academicYear: input.academicYear,
    studentCategory: 'continuing',
    transportRequired: input.transportRequired,
    lines,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const next: AppData = {
    ...data,
    admissions: data.admissions.map((a) =>
      a.id === admission.id
        ? {
            ...a,
            confirmedGrade: input.toGrade,
            academicYear: input.academicYear,
            studentCategory: 'continuing' as const,
            transportRequired: input.transportRequired,
            transportFeeAmount: input.transportRequired ? input.transportFeeAmount : 0,
            feeAccountId: account.id,
          }
        : a,
    ),
    feeAccounts: [account, ...data.feeAccounts],
  };
  saveData(next);
  return { data: next, account };
}

export function collectFeePayment(
  data: AppData,
  input: {
    accountId: string;
    paymentDate: string;
    paymentMode: PaymentMode;
    transactionNumber?: string;
    remarks?: string;
    receivedBy: string;
    allocations: Array<{ lineId: string; amount: number; discount: number }>;
  },
): { data: AppData; payment: FeePayment } | { error: string } {
  const account = data.feeAccounts.find((a) => a.id === input.accountId);
  if (!account) return { error: 'Fee account not found.' };
  if (!input.paymentMode) return { error: 'Select payment mode.' };
  if (input.paymentMode !== 'Cash' && !input.transactionNumber?.trim()) {
    return { error: 'Enter UTR / transaction number for online payment.' };
  }

  const allocs = input.allocations.filter((a) => a.amount > 0 || a.discount > 0);
  if (allocs.length === 0) return { error: 'Enter at least one paid amount or discount.' };

  const lines = account.lines.map((line) => {
    const alloc = allocs.find((a) => a.lineId === line.id);
    if (!alloc) return line;
    const discount = Math.max(0, alloc.discount);
    const paidAdd = Math.max(0, alloc.amount);
    const newDiscount = line.discount + discount;
    const newPaid = line.paidAmount + paidAdd;
    const balance = Math.max(0, line.feeAmount - newDiscount - newPaid);
    return {
      ...line,
      discount: newDiscount,
      paidAmount: newPaid,
      balance,
    };
  });

  const { number, counter } = nextFeeReceiptNumber(data);
  const payment: FeePayment = {
    id: uid('feepay'),
    accountId: account.id,
    receiptNumber: number,
    transactionId: `S${Date.now()}${counter}`,
    paymentDate: input.paymentDate,
    paymentMode: input.paymentMode,
    transactionNumber: input.transactionNumber?.trim(),
    remarks: input.remarks,
    receivedBy: input.receivedBy || 'Office Desk',
    allocations: allocs,
    totalPaid: allocs.reduce((s, a) => s + a.amount, 0),
    totalDiscount: allocs.reduce((s, a) => s + a.discount, 0),
    createdAt: new Date().toISOString(),
  };

  const nextAccount: StudentFeeAccount = {
    ...account,
    lines,
    updatedAt: new Date().toISOString(),
  };

  const next: AppData = {
    ...data,
    feeAccounts: data.feeAccounts.map((a) =>
      a.id === account.id ? nextAccount : a,
    ),
    feePayments: [payment, ...data.feePayments],
    counters: { ...data.counters, feeReceipt: counter },
  };
  saveData(next);
  return { data: next, payment };
}

export function saveFeeStructures(
  data: AppData,
  rows: FeeStructureRow[],
): AppData {
  const next = { ...data, feeStructures: rows };
  saveData(next);
  return next;
}

export function saveFeePlan(data: AppData, plan: FeePlan): AppData {
  const exists = data.feePlans.some((p) => p.id === plan.id);
  const feePlans = exists
    ? data.feePlans.map((p) => (p.id === plan.id ? plan : p))
    : [plan, ...data.feePlans];
  const counters = exists
    ? data.counters
    : { ...data.counters, feePlan: data.counters.feePlan + 1 };
  const next = { ...data, feePlans, counters };
  saveData(next);
  return next;
}

export function deleteFeePlan(data: AppData, id: string): AppData {
  const next = { ...data, feePlans: data.feePlans.filter((p) => p.id !== id) };
  saveData(next);
  return next;
}

export function saveSkuItem(data: AppData, item: SkuItem): AppData {
  const exists = data.skuItems.some((s) => s.id === item.id);
  const skuItems = exists
    ? data.skuItems.map((s) => (s.id === item.id ? item : s))
    : [item, ...data.skuItems];
  const counters = exists
    ? data.counters
    : { ...data.counters, sku: data.counters.sku + 1 };
  const next = { ...data, skuItems, counters };
  saveData(next);
  return next;
}

export function deleteSkuItem(data: AppData, id: string): AppData {
  const next = { ...data, skuItems: data.skuItems.filter((s) => s.id !== id) };
  saveData(next);
  return next;
}

export function updateSettings(data: AppData, settings: Partial<Settings>): AppData {
  const next: AppData = {
    ...data,
    settings: { ...data.settings, ...settings },
  };
  saveData(next);
  return next;
}

export function clearAllData(): AppData {
  const next = emptyData();
  saveData(next);
  return next;
}

export function maskAadhaar(aadhaar: string) {
  const digits = aadhaar.replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `**** **** ${digits.slice(-4)}`;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function accountTotals(account: StudentFeeAccount) {
  return {
    feeAmount: account.lines.reduce((s, l) => s + l.feeAmount, 0),
    discount: account.lines.reduce((s, l) => s + l.discount, 0),
    paid: account.lines.reduce((s, l) => s + l.paidAmount, 0),
    balance: account.lines.reduce((s, l) => s + l.balance, 0),
  };
}
