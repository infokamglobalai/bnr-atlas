import type { Application, Grade } from './types';
import { GRADES } from './types';
import './official-form.css';

function Mark({ checked }: { checked: boolean }) {
  return <span className={`of-box ${checked ? 'checked' : ''}`}>{checked ? '✓' : ''}</span>;
}

function Val({ children, tall }: { children?: string; tall?: boolean }) {
  const text = (children ?? '').trim();
  return (
    <div className={`of-value ${tall ? 'tall' : ''} ${text ? '' : 'empty'}`}>{text || '\u00a0'}</div>
  );
}

function SchoolHeader({ subtitle }: { subtitle?: string }) {
  return (
    <>
      <header className="of-header">
        <div className="of-logo">
          <img src={`${import.meta.env.BASE_URL}bnr-logo.png`} alt="BNR Public School" />
        </div>
        <div className="of-meta">
          <p className="of-trust">Jai Maruthi Social Welfare Trust (R)</p>
          <h1 className="of-school">BNR PUBLIC SCHOOL</h1>
          <p className="of-recognised">(Recognised by Govt. of Karnataka)</p>
          <p className="of-address">
            {subtitle ??
              'No. 48-51, Babanna Layout, Mallasandra, T. Dasarahalli, Bengaluru - 560057'}
          </p>
        </div>
      </header>
      <div className="of-accent" />
    </>
  );
}

export function OfficialApplicationForm({
  application,
  academicYear,
  enquiryNumber,
  applicationDate,
  onBack,
}: {
  application: Application;
  academicYear: string;
  enquiryNumber?: string;
  applicationDate?: string;
  onBack: () => void;
}) {
  const grade = application.applyingGrade as Grade;
  const date =
    applicationDate ||
    application.paymentDate ||
    application.createdAt?.slice(0, 10) ||
    '';

  return (
    <div className="official-print-view">
      <div className="official-actions no-print">
        <button type="button" className="btn" onClick={onBack}>
          ← Back to Applications
        </button>
        <button type="button" className="btn primary" onClick={() => window.print()}>
          Print Application Form
        </button>
        <button type="button" className="btn" onClick={() => window.print()}>
          Download as PDF
        </button>
      </div>

      <div className="official-sheet-wrap">
        {/* PAGE 1 */}
        <section className="official-page">
          <div className="official-frame">
            <SchoolHeader />

            <div className="of-title-row">
              <div className="of-title-block">
                <h2 className="of-title">Student Admission Application Form</h2>
                <div className="of-meta-grid">
                  <div className="of-field">
                    <span className="of-label">Application Number</span>
                    <Val>{application.applicationNumber}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Academic Year</span>
                    <Val>{academicYear}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Application Date</span>
                    <Val>{date}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Applying Grade</span>
                    <Val>{application.applyingGrade}</Val>
                  </div>
                </div>
              </div>
              <div className="of-photo">
                {application.studentPhoto ? (
                  <img src={application.studentPhoto} alt="Student" />
                ) : (
                  <>
                    Student
                    <br />
                    Photograph
                  </>
                )}
              </div>
            </div>

            <div className="of-section">
              <div className="of-section-head">1. Student Details</div>
              <div className="of-section-body">
                <div className="of-row cols-2">
                  <div className="of-field of-span-2">
                    <span className="of-label">Student Full Name (in BLOCK letters)</span>
                    <Val>{application.studentName}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Date of Birth (DD / MM / YYYY)</span>
                    <Val>{application.dateOfBirth}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Gender</span>
                    <div className="of-checks" style={{ marginTop: 6 }}>
                      <span className="of-check">
                        <Mark checked={application.gender === 'Male'} /> Male
                      </span>
                      <span className="of-check">
                        <Mark checked={application.gender === 'Female'} /> Female
                      </span>
                      <span className="of-check">
                        <Mark checked={application.gender === 'Other'} /> Other
                      </span>
                    </div>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Blood Group</span>
                    <Val />
                  </div>
                  <div className="of-field">
                    <span className="of-label">Nationality</span>
                    <Val>Indian</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Mother Tongue</span>
                    <Val />
                  </div>
                </div>
              </div>
            </div>

            <div className="of-section">
              <div className="of-section-head">2. Grade Applied For</div>
              <div className="of-section-body">
                <div className="of-checks">
                  {GRADES.map((g) => (
                    <span className="of-check" key={g}>
                      <Mark checked={grade === g} /> {g}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="of-section">
              <div className="of-section-head">3. Parent Details</div>
              <div className="of-section-body">
                <div className="of-subhead">Father’s Details</div>
                <div className="of-row cols-2">
                  <div className="of-field of-span-2">
                    <span className="of-label">Father’s Full Name</span>
                    <Val>{application.fatherName}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Occupation</span>
                    <Val />
                  </div>
                  <div className="of-field">
                    <span className="of-label">Mobile Number</span>
                    <Val>{application.fatherPhone}</Val>
                  </div>
                  <div className="of-field of-span-2">
                    <span className="of-label">Email Address</span>
                    <Val>{application.email}</Val>
                  </div>
                </div>

                <div className="of-subhead">Mother’s Details</div>
                <div className="of-row cols-2">
                  <div className="of-field of-span-2">
                    <span className="of-label">Mother’s Full Name</span>
                    <Val>{application.motherName}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Occupation</span>
                    <Val />
                  </div>
                  <div className="of-field">
                    <span className="of-label">Mobile Number</span>
                    <Val>{application.motherPhone}</Val>
                  </div>
                  <div className="of-field of-span-2">
                    <span className="of-label">Email Address</span>
                    <Val />
                  </div>
                </div>

                <div className="of-subhead">Guardian Details (if applicable)</div>
                <div className="of-row cols-3">
                  <div className="of-field">
                    <span className="of-label">Guardian Name</span>
                    <Val />
                  </div>
                  <div className="of-field">
                    <span className="of-label">Relationship</span>
                    <Val />
                  </div>
                  <div className="of-field">
                    <span className="of-label">Contact Number</span>
                    <Val />
                  </div>
                </div>
              </div>
            </div>

            <div className="of-section">
              <div className="of-section-head">4. Previous School Details</div>
              <div className="of-section-body">
                <div className="of-row cols-2">
                  <div className="of-field of-span-2">
                    <span className="of-label">Previous School Name</span>
                    <Val>{application.previousSchoolName}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Previous Class</span>
                    <Val>{application.previousClass}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Previous Board</span>
                    <Val>{application.previousBoard}</Val>
                  </div>
                  <div className="of-field of-span-2">
                    <span className="of-label">Transfer Certificate Available</span>
                    <div className="of-checks" style={{ marginTop: 6 }}>
                      <span className="of-check">
                        <Mark checked={false} /> Yes
                      </span>
                      <span className="of-check">
                        <Mark checked={false} /> No
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="of-page-no">Page 1 of 2</div>
          </div>
        </section>

        {/* PAGE 2 */}
        <section className="official-page">
          <div className="official-frame">
            <SchoolHeader subtitle="Student Admission Application Form · Continuation Sheet" />

            <div className="of-section">
              <div className="of-section-head">5. Address Details</div>
              <div className="of-section-body">
                <div className="of-row cols-2">
                  <div className="of-field of-span-2">
                    <span className="of-label">House Number / Street / Full Address</span>
                    <Val tall>{application.address}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Area</span>
                    <Val />
                  </div>
                  <div className="of-field">
                    <span className="of-label">City</span>
                    <Val>Bengaluru</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">State</span>
                    <Val>Karnataka</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">PIN Code</span>
                    <Val />
                  </div>
                  <div className="of-field of-span-2">
                    <span className="of-label">Permanent Address (if different)</span>
                    <Val tall />
                  </div>
                </div>
              </div>
            </div>

            <div className="of-section">
              <div className="of-section-head teal">6. Application Fee Details</div>
              <div className="of-section-body">
                <div className="of-row cols-3">
                  <div className="of-field">
                    <span className="of-label">Application Fee</span>
                    <div className="of-value">₹ {application.feeAmount || 100}</div>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Payment Date</span>
                    <Val>{application.paymentDate}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Payment Status</span>
                    <div className="of-checks" style={{ marginTop: 6 }}>
                      <span className="of-check">
                        <Mark checked={application.feeStatus === 'Paid'} /> Paid
                      </span>
                      <span className="of-check">
                        <Mark checked={application.feeStatus === 'Pending'} /> Pending
                      </span>
                    </div>
                  </div>
                  <div className="of-field of-span-2">
                    <span className="of-label">Payment Mode</span>
                    <div className="of-checks" style={{ marginTop: 6 }}>
                      <span className="of-check">
                        <Mark checked={application.paymentMode === 'Cash'} /> Cash
                      </span>
                      <span className="of-check">
                        <Mark checked={application.paymentMode === 'UPI'} /> UPI
                      </span>
                      <span className="of-check">
                        <Mark checked={application.paymentMode === 'Bank Transfer'} /> Bank
                        Transfer
                      </span>
                    </div>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Transaction Reference Number</span>
                    <Val>{application.transactionNumber}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Receipt Number</span>
                    <Val>{application.applicationNumber}</Val>
                  </div>
                </div>
              </div>
            </div>

            <div className="of-section">
              <div className="of-section-head">7. Parent / Guardian Declaration</div>
              <div className="of-section-body">
                <p className="of-declaration">
                  I hereby declare that the information provided in this application form is true
                  and correct to the best of my knowledge. I understand that submitting this
                  application does not guarantee admission.
                </p>
                <div className="of-sign-row">
                  <div className="of-sign-block">
                    <div className="of-sign-line">Parent / Guardian Signature</div>
                  </div>
                  <div className="of-sign-block">
                    <div className="of-sign-line">Date</div>
                  </div>
                  <div className="of-sign-block">
                    <div className="of-sign-line">Place</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="of-section of-office">
              <div className="of-section-head">8. Office Use Only</div>
              <div className="of-section-body">
                <div className="of-row cols-3">
                  <div className="of-field">
                    <span className="of-label">Enquiry Number</span>
                    <Val>{enquiryNumber}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Application Number</span>
                    <Val>{application.applicationNumber}</Val>
                  </div>
                  <div className="of-field">
                    <span className="of-label">Application Fee Status</span>
                    <Val>{application.feeStatus}</Val>
                  </div>
                  <div className="of-field of-span-2">
                    <span className="of-label">Documents Received</span>
                    <Val tall />
                  </div>
                  <div className="of-field">
                    <span className="of-label">Verified By</span>
                    <Val />
                  </div>
                  <div className="of-field of-span-2">
                    <span className="of-label">Remarks</span>
                    <Val />
                  </div>
                </div>
                <div
                  className="of-sign-row"
                  style={{ gridTemplateColumns: '1fr 1fr', marginTop: 24 }}
                >
                  <div className="of-sign-block">
                    <div className="of-sign-line">Authorized Signature</div>
                  </div>
                  <div className="of-sign-block">
                    <div className="of-sign-line">School Seal / Date</div>
                  </div>
                </div>
              </div>
            </div>

            <p className="of-footer-note">
              This is an official document of BNR Public School · Jai Maruthi Social Welfare Trust
              (R) · Bengaluru
            </p>
            <div className="of-page-no">Page 2 of 2</div>
          </div>
        </section>
      </div>
    </div>
  );
}
