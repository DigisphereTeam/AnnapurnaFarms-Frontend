import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const MemberDetails = () => {
  const { memberId } = useParams();
  const navigate = useNavigate();

  // Mock detail record (replace with GET /api/admin/membership/members/:memberId)
  const [member] = useState({
    id: memberId || 'AF-M1043',
    name: 'Ravi Teja',
    initials: 'RT',
    status: 'Expiring soon',
    phone: '90000 45612',
    email: 'ravi.teja@example.com',
    address: 'Kukatpally, Hyderabad',
    customerSince: 'Aug 2025',
    totalOrders: 22,
    planName: 'Annapurna Gold',
    planSubtitle: 'Yearly plan · Rs. 499/-',
    billingCycle: 'Yearly',
    amountPaid: 'Rs. 499/-',
    paymentMeta: 'UPI · 26 Nov 2025',
    startDate: '26 Nov 2025',
    endDate: '25 Nov 2026',
    endNote: 'Ends tomorrow',
    joinedVia: 'Website',
    memberDiscount: '10% on powders & masalas',
    discountSub: 'Free delivery above Rs. 299',
    discountGivenSoFar: 'Rs. 610',
    discountOrdersNote: 'Across 14 member orders',
    renewalReminder: 'Sent 18 Nov 2026',
    renewalChannel: 'WhatsApp + SMS',
    payments: [
      {
        invoice: 'INV-2025-1187',
        date: '26 Nov 2025',
        description: 'Gold · yearly · new',
        amount: 'Rs. 499/-',
        method: 'UPI',
        ref: 'pay_Nx81KqT2',
        status: 'Paid',
      },
      {
        invoice: '—',
        date: '25 Nov 2026',
        description: 'Gold · yearly · renewal',
        amount: 'Rs. 499/-',
        method: '—',
        ref: '—',
        status: 'Due',
      },
    ],
    activityLog: [
      {
        timestamp: '20 Nov 2026, 11:05',
        message: 'Admin note added',
        actor: 'Admin',
      },
      {
        timestamp: '18 Nov 2026, 09:00',
        message: 'Renewal reminder sent on WhatsApp and SMS (7 days before end)',
        actor: 'System',
      },
      {
        timestamp: '26 Nov 2025, 10:42',
        message: 'Joined Annapurna Gold (yearly) on the website - paid Rs. 499/- by UPI',
        actor: 'Customer',
      },
    ],
  });

  const [adminNote, setAdminNote] = useState('');
  const [noteSavedMsg, setNoteSavedMsg] = useState('');

  const handleSaveNote = () => {
    if (!adminNote.trim()) return;
    // Replace with POST /api/admin/membership/members/:memberId/notes
    setNoteSavedMsg('Note saved');
    setTimeout(() => setNoteSavedMsg(''), 2000);
  };

  const handleExportMember = () => {
    alert(`Exporting membership record for ${member.id}...`);
  };

  return (
    <div className="member-details-page">
      {/* Top Breadcrumb */}
      <div className="admin-breadcrumb mb-3">
        <span>Dashboard</span> / <span>Membership</span> / <span>Members</span> /{' '}
        <span className="text-dark fw-medium">{member.id}</span>
      </div>

      {/* Header & Actions */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-start gap-3 mb-3">
        <div>
          <h2 className="admin-page-title mb-1">Member details</h2>
          <p className="admin-page-subtitle mb-0">
            Membership record for {member.id} · {member.name}
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-admin-solid"
            onClick={handleExportMember}
          >
            Export
          </button>
        </div>
      </div>

      {/* Back Link */}
      <div className="mb-4">
        <button
          type="button"
          className="back-nav-link"
          onClick={() => navigate('/admin-dashboard/membership/members')}
        >
          &lt; Back to members
        </button>
      </div>

      {/* Main Two-Column Grid */}
      <div className="row g-3">
        {/* Left Column: Profile Card + Admin Notes */}
        <div className="col-12 col-lg-4 d-flex flex-column gap-3">
          {/* Customer Info Card */}
          <div className="admin-card">
            <div className="d-flex align-items-center gap-3 mb-3 pb-3 border-bottom">
              <div className="member-avatar-circle">{member.initials}</div>
              <div>
                <h5 className="mb-1 fw-bold text-dark fs-6">{member.name}</h5>
                {/* <button
                  type="button"
                  className="admin-text-link border-0 bg-transparent p-0"
                  onClick={() => navigate('/admin-dashboard/users-list')}
                >
                  Open customer profile
                </button> */}
              </div>
            </div>

            <div className="member-meta-list">
              <div className="member-meta-row">
                <span className="meta-key">Member ID</span>
                <span className="meta-val fw-semibold">{member.id}</span>
              </div>
              <div className="member-meta-row">
                <span className="meta-key">Phone</span>
                <span className="meta-val">{member.phone}</span>
              </div>
              <div className="member-meta-row">
                <span className="meta-key">Email</span>
                <span className="meta-val">{member.email}</span>
              </div>
              <div className="member-meta-row">
                <span className="meta-key">Address</span>
                <span className="meta-val">{member.address}</span>
              </div>
              <div className="member-meta-row">
                <span className="meta-key">Customer since</span>
                <span className="meta-val">{member.customerSince}</span>
              </div>
              <div className="member-meta-row">
                <span className="meta-key">Total orders</span>
                <span className="meta-val fw-semibold">{member.totalOrders}</span>
              </div>
            </div>
          </div>

          {/* Admin Notes Card */}
          <div className="admin-card">
            <h6 className="card-section-title mb-3">Admin notes</h6>
            <textarea
              rows="3"
              className="form-control editor-input mb-3"
              placeholder="Add internal notes about this member..."
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
            />
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-admin-outline btn-sm"
                onClick={handleSaveNote}
              >
                Save note
              </button>
              {noteSavedMsg && (
                <span className="small text-success fw-medium">{noteSavedMsg}</span>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Membership Info, Payments & Activity Log */}
        <div className="col-12 col-lg-8 d-flex flex-column gap-3">
          {/* Membership Summary Card */}
          <div className="admin-card">
            <div className="d-flex align-items-center gap-2 mb-3">
              <h5 className="card-section-title mb-0">Membership</h5>
              <span className="status-pill status-expiring">{member.status}</span>
            </div>

            <div className="row g-3 pb-3 border-bottom">
              <div className="col-6 col-sm-3">
                <div className="detail-field-label">Plan</div>
                <div className="detail-field-val fw-semibold">{member.planName}</div>
                <div className="detail-field-sub">{member.planSubtitle}</div>
              </div>
              <div className="col-6 col-sm-3">
                <div className="detail-field-label">Billing cycle</div>
                <div className="detail-field-val fw-semibold">{member.billingCycle}</div>
              </div>
              <div className="col-6 col-sm-3">
                <div className="detail-field-label">Amount paid</div>
                <div className="detail-field-val fw-semibold">{member.amountPaid}</div>
                <div className="detail-field-sub">{member.paymentMeta}</div>
              </div>
              <div className="col-6 col-sm-3">
                <div className="detail-field-label">Start date</div>
                <div className="detail-field-val fw-semibold">{member.startDate}</div>
              </div>
            </div>

            <div className="row g-3 pt-3 pb-3 border-bottom">
              <div className="col-6 col-sm-3">
                <div className="detail-field-label">End date</div>
                <div className="detail-field-val fw-semibold">{member.endDate}</div>
                <div className="detail-field-sub">{member.endNote}</div>
              </div>
              <div className="col-6 col-sm-3">
                <div className="detail-field-label">Joined via</div>
                <div className="detail-field-val fw-semibold">{member.joinedVia}</div>
              </div>
              <div className="col-6 col-sm-3">
                <div className="detail-field-label">Member discount</div>
                <div className="detail-field-val fw-semibold">{member.memberDiscount}</div>
                <div className="detail-field-sub">{member.discountSub}</div>
              </div>
              <div className="col-6 col-sm-3">
                <div className="detail-field-label">Discount given so far</div>
                <div className="detail-field-val fw-semibold">{member.discountGivenSoFar}</div>
                <div className="detail-field-sub">{member.discountOrdersNote}</div>
              </div>
            </div>

            <div className="pt-3">
              <div className="detail-field-label">Renewal reminder</div>
              <div className="detail-field-val fw-semibold">{member.renewalReminder}</div>
              <div className="detail-field-sub">{member.renewalChannel}</div>
            </div>
          </div>

          {/* Membership Payments Card */}
          <div className="admin-card">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="card-section-title mb-0">Membership payments</h5>
            </div>

            <div className="table-responsive">
              <table className="table admin-clean-table mb-0 align-middle">
                <thead>
                  <tr>
                    <th>Invoice no.</th>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Transaction ref</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {member.payments.map((pmt, idx) => (
                    <tr key={idx}>
                      <td className="text-muted">{pmt.invoice}</td>
                      <td>{pmt.date}</td>
                      <td>{pmt.description}</td>
                      <td>{pmt.amount}</td>
                      <td>{pmt.method}</td>
                      <td className="text-muted">{pmt.ref}</td>
                      <td>
                        <span
                          className={`status-pill ${
                            pmt.status === 'Paid' ? 'status-active' : 'status-expiring'
                          }`}
                        >
                          {pmt.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Activity Log Card */}
          <div className="admin-card">
            <h5 className="card-section-title mb-3">Activity log</h5>

            <div className="d-flex flex-column gap-3">
              {member.activityLog.map((log, idx) => (
                <div
                  key={idx}
                  className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-1 activity-log-item"
                >
                  <div className="d-flex flex-column flex-sm-row gap-1 gap-sm-3">
                    <span className="activity-time">{log.timestamp}</span>
                    <span className="activity-msg">{log.message}</span>
                  </div>
                  <span className="activity-actor">{log.actor}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MemberDetails;