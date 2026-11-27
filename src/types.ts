export const GRADES = [
  'Pre-Nursery',
  'Pre-LKG',
  'Pre-UKG',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
] as const;

export type Grade = (typeof GRADES)[number];

export const ENQUIRY_STATUSES = [
  'New',
  'Interested',
  'Not Interested',
  'Application Submitted',
] as const;

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const APPLICATION_STATUSES = [
  'Submitted',
  'Fee Pending',
  'Ready for Admission',
  'Admitted',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer'] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const ADMISSION_FEE_PLANS = ['Full', 'Term-wise'] as const;
export type AdmissionFeePlan = (typeof ADMISSION_FEE_PLANS)[number];

export const GENDERS = ['Male', 'Female', 'Other'] as const;
export type Gender = (typeof GENDERS)[number];

export interface Enquiry {
  id: string;
  enquiryNumber: string;
  studentName: string;
  dateOfBirth: string;
  gender: Gender;
  interestedGrade: Grade;
  fatherName: string;
  motherName: string;
  phone: string;
  alternatePhone: string;
  address: string;
  enquiryDate: string;
  academicYear: string;
  previousSchool: string;
  remarks: string;
  status: EnquiryStatus;
  createdAt: string;
}

export interface Application {
  id: string;
  applicationNumber: string;
  enquiryId?: string;
  studentName: string;
  dateOfBirth: string;
  gender: Gender;
  applyingGrade: Grade;
  studentPhoto?: string;
  fatherName: string;
  motherName: string;
  fatherPhone: string;
  motherPhone: string;
  email: string;
  address: string;
  previousSchoolName: string;
  previousClass: string;
  previousBoard: string;
  feeAmount: number;
  paymentMode?: PaymentMode;
  paymentDate?: string;
  transactionNumber?: string;
  feeStatus: 'Paid' | 'Pending';
  status: ApplicationStatus;
  createdAt: string;
}

export interface Admission {
  id: string;
  admissionNumber: string;
  applicationId: string;
  admissionDate: string;
  academicYear: string;
  confirmedGrade: Grade;
  pen: string;
  aadhaar: string;
  apaarId: string;
  sacsId: string;
  studentName: string;
  dateOfBirth: string;
  gender: Gender;
  fatherName: string;
  motherName: string;
  fatherPhone: string;
  motherPhone: string;
  email: string;
  address: string;
  studentPhoto?: string;
  /** Total admission fee for the year */
  admissionFeeTotal: number;
  /** How parent chose to pay */
  admissionFeePlan: AdmissionFeePlan;
  /** Amount collected today */
  admissionFeePaidNow: number;
  /** Still to collect later (term-wise) */
  admissionFeeBalance: number;
  termsTotal: number;
  termsPaid: number;
  admissionFeePaymentMode: PaymentMode;
  admissionFeePaymentDate: string;
  admissionFeeTransactionNumber?: string;
  /** New admission vs promoted / continuing */
  studentCategory: StudentFeeCategory;
  transportRequired: boolean;
  transportFeeAmount: number;
  /** Manual other-activity fee (new Class I–X only) */
  otherActivityFee: number;
  /** Selected SKU item ids at admission */
  selectedSkuIds: string[];
  /** Linked fee account */
  feeAccountId?: string;
  createdAt: string;
}

export interface Settings {
  applicationFeeAmount: number;
  /** Full year admission fee (legacy fallback) */
  admissionFeeAmount: number;
  /** Amount for one term when paying term-wise */
  admissionFeeTermAmount: number;
  /** How many terms in the year */
  admissionTerms: number;
  /** Default transport fee (can override per student) */
  transportFeeAmount: number;
  schoolCode: string;
  schoolName: string;
  academicYear: string;
  campus: string;
}

/** New joiners vs promoted / continuing students */
export type StudentFeeCategory = 'new_admission' | 'continuing';

export interface FeeStructureRow {
  id: string;
  academicYear: string;
  grade: Grade;
  /** Fee for brand-new admissions */
  newAdmissionFee: number;
  /** Fee for students promoted / continuing from previous class */
  continuingFee: number;
  /** Co-curricular (mainly Class V–X) */
  coCurricularFee: number;
  /** Class I–X new admissions may add manual other-activity amount */
  allowsOtherActivityFee: boolean;
  sortOrder: number;
}

/** Admin-created dynamic fee plan */
export interface FeePlan {
  id: string;
  name: string;
  academicYear: string;
  description: string;
  active: boolean;
  lines: FeePlanLine[];
  createdAt: string;
}

export interface FeePlanLine {
  id: string;
  name: string;
  amount: number;
  grade?: Grade | 'All';
  optional: boolean;
}

export type SkuCategory = 'Books' | 'Uniform' | 'Stationery' | 'Other';

export interface SkuItem {
  id: string;
  schoolCode: string;
  skuCode: string;
  name: string;
  category: SkuCategory;
  grade?: Grade;
  amount: number;
  active: boolean;
}

export type FeeChargeKind =
  | 'tuition'
  | 'co_curricular'
  | 'other_activity'
  | 'transport'
  | 'sku'
  | 'custom'
  | 'application';

export interface FeeChargeLine {
  id: string;
  kind: FeeChargeKind;
  particular: string;
  feeAmount: number;
  discount: number;
  paidAmount: number;
  balance: number;
  academicYear: string;
}

export interface StudentFeeAccount {
  id: string;
  admissionId?: string;
  applicationId?: string;
  admissionNumber?: string;
  applicationNumber?: string;
  studentName: string;
  fatherName: string;
  phone: string;
  grade: Grade;
  academicYear: string;
  studentCategory: StudentFeeCategory;
  transportRequired: boolean;
  lines: FeeChargeLine[];
  createdAt: string;
  updatedAt: string;
}

export interface FeePayment {
  id: string;
  accountId: string;
  receiptNumber: string;
  transactionId: string;
  paymentDate: string;
  paymentMode: PaymentMode;
  transactionNumber?: string;
  remarks?: string;
  receivedBy: string;
  /** lineId → amount paid in this receipt */
  allocations: Array<{ lineId: string; amount: number; discount: number }>;
  totalPaid: number;
  totalDiscount: number;
  createdAt: string;
}

export interface AppData {
  enquiries: Enquiry[];
  applications: Application[];
  admissions: Admission[];
  feeStructures: FeeStructureRow[];
  feePlans: FeePlan[];
  skuItems: SkuItem[];
  feeAccounts: StudentFeeAccount[];
  feePayments: FeePayment[];
  settings: Settings;
  counters: {
    enquiry: number;
    application: number;
    admission: number;
    feeReceipt: number;
    sku: number;
    feePlan: number;
  };
}

export type Page =
  | 'dashboard'
  | 'admissions-home'
  | 'enquiry-list'
  | 'enquiry-form'
  | 'application-list'
  | 'application-form'
  | 'admission-search'
  | 'admission-confirm'
  | 'settings'
  | 'print-application'
  | 'print-fee-receipt'
  | 'print-admission'
  | 'fees-home'
  | 'fee-structure'
  | 'fee-plans'
  | 'fee-skus'
  | 'fee-collect'
  | 'fee-receipt-print'
  | 'promote-students';