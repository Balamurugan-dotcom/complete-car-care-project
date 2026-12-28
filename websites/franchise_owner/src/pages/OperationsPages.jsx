import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Search, CheckCircle2, XCircle, Wrench, Car, Users, Package, Eye, X, Phone, Mail, Ban, UserX, RotateCcw, AlertTriangle, LayoutGrid, List } from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';
import TechnicianRegistrationModal from '../components/TechnicianRegistrationModal';

export function TechnicianManagementPage() {
  const { data, updateTechnicianStatus } = useFranchise();
  const [showRegister, setShowRegister] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [govModal, setGovModal] = useState(null); // { tech, action: 'suspend' | 'reactivate' | 'dismiss' }
  const [detailTech, setDetailTech] = useState(null);
  const [govReason, setGovReason] = useState('');
  const [govError, setGovError] = useState('');
  const [govSubmitting, setGovSubmitting] = useState(false);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 5000);
  };

  const openGovernance = (tech, action) => {
    setGovModal({ tech, action });
    setGovReason('');
    setGovError('');
  };

  const confirmGovernance = async (e) => {
    e.preventDefault();
    if (!govModal) return;
    const trimmed = govReason.trim();
    if ((govModal.action === 'suspend' || govModal.action === 'dismiss') && trimmed.length < 5) {
      setGovError('Please enter a brief reason (at least 5 characters) for the workshop audit log.');
      return;
    }
    setGovSubmitting(true);
    setGovError('');
    try {
      await updateTechnicianStatus(govModal.tech.id, govModal.action, trimmed);
      const verb =
        govModal.action === 'suspend'
          ? 'suspended'
          : govModal.action === 'dismiss'
            ? 'permanently dismissed'
            : 'reactivated';
      showFeedback('success', `Technician ${govModal.tech.name} has been ${verb}.`);
      setGovModal(null);
      setGovReason('');
    } catch (err) {
      setGovError(err.message || 'Unable to update technician status.');
    } finally {
      setGovSubmitting(false);
    }
  };

  const filteredTechs = (data.technicians || []).filter((t) => {
    const st = t.accountStatus || (t.status === 'Active' ? 'active' : 'suspended');
    if (statusFilter !== 'all' && st !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(t.name || '').toLowerCase().includes(q) ||
      String(t.code || '').toLowerCase().includes(q) ||
      String(t.mobile || '').toLowerCase().includes(q) ||
      String(t.specialization || '').toLowerCase().includes(q)
    );
  });

  const activeCount = (data.technicians || []).filter((t) => (t.accountStatus || 'active') === 'active').length;
  const suspendedCount = (data.technicians || []).filter((t) => t.accountStatus === 'suspended').length;
  const dismissedCount = (data.technicians || []).filter((t) => t.accountStatus === 'dismissed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Technician Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Register workshop technicians, track availability, or suspend and dismiss accounts assigned to your franchise.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRegister(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium w-fit cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} /> Register New Technician
        </button>
      </div>

      {feedback.text && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showRegister && (
        <TechnicianRegistrationModal
          onClose={() => setShowRegister(false)}
          onSuccess={(techName) => {
            showFeedback('success', `Technician ${techName} registered and linked to ${data.profile.franchiseId}.`);
          }}
        />
      )}

      {detailTech &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
              <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-lg font-bold text-[#0F172A]">{detailTech.name}</h3>
                  <span className="font-mono text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md">
                    {detailTech.code || String(detailTech.id).slice(-6).toUpperCase()}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold ${
                      String(detailTech.status || 'Active').toLowerCase() === 'active'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : String(detailTech.status || '').toLowerCase() === 'dismissed'
                        ? 'bg-rose-50 border-rose-200 text-rose-700'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    {detailTech.status || 'Active'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTech(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 text-xs">
                <div>
                  <h4 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Personal &amp; Address Details</h4>
                  <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <div><span className="text-slate-500">Full Name:</span> <strong className="text-[#0F172A]">{detailTech.name || '—'}</strong></div>
                    <div><span className="text-slate-500">Date of Birth:</span> <strong className="text-[#0F172A]">{detailTech.dob || '—'}</strong></div>
                    <div><span className="text-slate-500">Mobile:</span> <strong className="text-[#0F172A]">{detailTech.mobile || '—'}</strong></div>
                    <div><span className="text-slate-500">Alt Mobile:</span> <strong className="text-[#0F172A]">{detailTech.altMobile || '—'}</strong></div>
                    <div className="sm:col-span-2"><span className="text-slate-500">Email:</span> <strong className="text-[#0F172A]">{detailTech.email || '—'}</strong></div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-500">Address:</span>{' '}
                      <strong className="text-[#0F172A]">
                        {[detailTech.address, detailTech.city, detailTech.district, detailTech.state, detailTech.pincode].filter(Boolean).join(', ') || '—'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Professional &amp; Shift Details</h4>
                  <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <div><span className="text-slate-500">Specialization:</span> <strong className="text-[#0F172A]">{detailTech.specialization || '—'}</strong></div>
                    <div><span className="text-slate-500">Experience:</span> <strong className="text-[#0F172A]">{detailTech.experience || '0 yrs'}</strong></div>
                    <div><span className="text-slate-500">Rating:</span> <strong className="text-[#0F172A]">{detailTech.rating ?? '4.8'}</strong></div>
                    <div><span className="text-slate-500">Shift Timing:</span> <strong className="text-[#0F172A]">{detailTech.workShift || 'General (9 AM - 6 PM)'}</strong></div>
                    <div><span className="text-slate-500">Availability:</span> <strong className="text-[#0F172A]">{detailTech.availability || 'Available'}</strong></div>
                    <div><span className="text-slate-500">Assigned Jobs:</span> <strong className="text-[#0F172A]">{detailTech.assignedJobs ?? 0}</strong></div>
                  </div>
                </div>

                {(Array.isArray(detailTech.skills) && detailTech.skills.length > 0) && (
                  <div>
                    <h4 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Skills &amp; Certifications</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {detailTech.skills.map((sk) => (
                        <span key={sk} className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#2563EB] font-medium">{sk}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Emergency Contact &amp; Account Info</h4>
                  <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <div><span className="text-slate-500">Emergency Contact:</span> <strong className="text-[#0F172A]">{detailTech.emergencyName || '—'}</strong></div>
                    <div><span className="text-slate-500">Relationship:</span> <strong className="text-[#0F172A]">{detailTech.emergencyRelation || '—'}</strong></div>
                    <div><span className="text-slate-500">Emergency Phone:</span> <strong className="text-[#0F172A]">{detailTech.emergencyPhone || '—'}</strong></div>
                    <div><span className="text-slate-500">Login Email:</span> <strong className="text-[#0F172A]">{detailTech.email || '—'}</strong></div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDetailTech(null)}
                  className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${(data.technicians || []).length})` },
            { id: 'active', label: `Active (${activeCount})` },
            { id: 'suspended', label: `Suspended (${suspendedCount})` },
            { id: 'dismissed', label: `Dismissed (${dismissedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search technician name, code, phone..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {filteredTechs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" strokeWidth={1.75} />
          <p className="text-sm font-medium text-slate-700">No technicians match this filter.</p>
          <p className="text-xs text-slate-500 mt-1">Register a new technician or adjust the status filter above.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filteredTechs.map((t, idx) => {
            const st = t.accountStatus || (t.status === 'Active' ? 'active' : 'suspended');
            const badgeCls =
              st === 'dismissed'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : st === 'suspended'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200';
            return (
              <div
                key={t.id}
                className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                  st === 'dismissed'
                    ? 'border-rose-200/80 bg-rose-50/20'
                    : st === 'suspended'
                      ? 'border-amber-200/90'
                      : 'border-slate-200'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-extrabold text-black text-sm">{idx + 1}.</span>
                        <h3 className="font-semibold text-[#0F172A] truncate">{t.name}</h3>
                        <span className="font-mono text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          {t.code || String(t.id).slice(-6).toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {t.specialization} • {t.experience} • Rating {t.rating}
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 ${badgeCls}`}>
                      {t.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      {t.mobile}
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      {t.email}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span>Shift: {t.workShift || 'Day'}</span>
                    <span>•</span>
                    <span>Assigned Jobs: {t.assignedJobs ?? 0}</span>
                    <span>•</span>
                    <span className={st === 'active' ? 'text-indigo-600 font-semibold' : 'text-slate-500 font-medium'}>
                      {t.availability}
                    </span>
                  </div>

                  {st !== 'active' && t.statusReason && (
                    <div
                      className={`mt-2 px-3 py-2 rounded-xl border text-xs ${
                        st === 'dismissed'
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      <span className="font-semibold capitalize">{st} reason:</span> {t.statusReason}
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailTech(t)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#2563EB] transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#2563EB]" strokeWidth={1.75} />
                    View Details
                  </button>
                  {st === 'dismissed' ? (
                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-rose-600">
                        Permanently dismissed — portal login and job assignment disabled
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Remove ${t.name} permanently?`)) return;
                          const token = sessionStorage.getItem('cccp_franchise_session_v2') || '';
                          await fetch(`/api/v1/admin/technicians/${t.id}`, {
                            method: 'DELETE',
                            headers: token ? { Authorization: `Bearer ${token}` } : {},
                          }).catch(() => {});
                          window.location.reload();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer shrink-0"
                      >
                        <UserX className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Remove</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {st === 'active' ? (
                        <button
                          type="button"
                          onClick={() => openGovernance(t, 'suspend')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Suspend</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openGovernance(t, 'reactivate')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Reactivate</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openGovernance(t, 'dismiss')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer"
                      >
                        <UserX className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Dismiss</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Technician Suspend / Reactivate / Dismiss Confirmation Modal */}
      {govModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !govSubmitting && setGovModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    govModal.action === 'dismiss'
                      ? 'bg-rose-100 text-rose-700'
                      : govModal.action === 'suspend'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {govModal.action === 'dismiss' ? (
                    <UserX className="w-4 h-4" strokeWidth={1.75} />
                  ) : govModal.action === 'suspend' ? (
                    <Ban className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    {govModal.action === 'dismiss'
                      ? 'Dismiss Technician Permanently'
                      : govModal.action === 'suspend'
                        ? 'Suspend Technician Account'
                        : 'Reactivate Technician Account'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {govModal.tech.name} ({govModal.tech.code || govModal.tech.mobile})
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={govSubmitting}
                onClick={() => setGovModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={confirmGovernance} className="p-6 space-y-4">
              <div
                className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                  govModal.action === 'dismiss'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : govModal.action === 'suspend'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  {govModal.action === 'dismiss'
                    ? 'Dismissing permanently revokes this technician’s login and blocks future job assignments. This action is recorded in the platform audit log.'
                    : govModal.action === 'suspend'
                      ? 'Suspending immediately blocks this technician from signing into the Technician Portal and prevents new job assignments until reactivated.'
                      : 'Reactivating restores this technician’s portal sign-in and makes them eligible for workshop job assignments again.'}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {govModal.action === 'reactivate' ? 'Note (optional)' : 'Reason for action *'}
                </label>
                <textarea
                  rows={3}
                  value={govReason}
                  onChange={(e) => setGovReason(e.target.value)}
                  placeholder={
                    govModal.action === 'dismiss'
                      ? 'e.g., Employment terminated / repeated QC non-compliance'
                      : govModal.action === 'suspend'
                        ? 'e.g., Temporarily suspended pending safety review'
                        : 'e.g., Issue resolved, resuming workshop duty'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {govError && <p className="text-xs text-rose-600 font-medium mt-1.5">{govError}</p>}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={govSubmitting}
                  onClick={() => setGovModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={govSubmitting}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60 ${
                    govModal.action === 'dismiss'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : govModal.action === 'suspend'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {govSubmitting
                    ? 'Updating...'
                    : govModal.action === 'dismiss'
                      ? 'Confirm Dismiss'
                      : govModal.action === 'suspend'
                        ? 'Confirm Suspend'
                        : 'Confirm Reactivate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function ScheduleManagementPage() {
  const { data } = useFranchise();
  const [view, setView] = useState('Daily');
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[#0F172A]">Schedule Management</h1>
        <div className="flex gap-2">
          {['Daily', 'Weekly', 'Monthly'].map((v) => (
            <button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 rounded-xl text-xs font-medium ${view === v ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200'}`}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <p className="text-xs font-medium uppercase text-slate-400">{view} Appointment Slots</p>
        {data.bookings.map((b) => (
          <div key={b.id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-xs">
            <span className="font-medium text-[#0F172A]">{b.date} • {b.time} — {b.customerName} ({b.regNumber})</span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-medium">{b.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VehicleManagementPage() {
  const { data, loadingLive } = useFranchise();
  const [q, setQ] = useState('');
  const [fuelFilter, setFuelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  const vehicles = React.useMemo(() => {
    const map = new Map();
    (data.bookings || []).forEach((b) => {
      const key = (b.regNumber || b.id || '').trim().toUpperCase();
      if (!key) return;
      if (!map.has(key)) {
        map.set(key, {
          ...b,
          history: [b],
        });
      } else {
        map.get(key).history.push(b);
      }
    });
    return Array.from(map.values());
  }, [data.bookings]);

  const fuelOptions = React.useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.fuelType).filter(Boolean))),
    [vehicles]
  );
  const statusOptions = React.useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.status).filter(Boolean))),
    [vehicles]
  );

  const list = vehicles.filter((v) => {
    const query = q.trim().toLowerCase();
    const matchesQ =
      !query ||
      String(v.regNumber || '').toLowerCase().includes(query) ||
      String(v.customerName || '').toLowerCase().includes(query) ||
      String(v.vehicleBrand || '').toLowerCase().includes(query) ||
      String(v.vehicleModel || '').toLowerCase().includes(query);
    const matchesFuel = fuelFilter === 'all' || v.fuelType === fuelFilter;
    const matchesStatus = statusFilter === 'all' || v.status === statusFilter;
    return matchesQ && matchesFuel && matchesStatus;
  });

  const hasActiveFilters = Boolean(q.trim() || fuelFilter !== 'all' || statusFilter !== 'all');
  const clearFilters = () => {
    setQ('');
    setFuelFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-[#0F172A]">Vehicle Management</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100">
              {vehicles.length} Registered
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manage customer vehicles registered with your franchise.
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by Registration Number or Customer..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
          <select
            value={fuelFilter}
            onChange={(e) => setFuelFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700"
          >
            <option value="all">All Fuel Types</option>
            {fuelOptions.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700"
          >
            <option value="all">All Statuses</option>
            {statusOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-3 py-2 rounded-xl text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 transition"
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="inline-flex items-center rounded-xl border border-gray-200 bg-white p-1 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === 'grid'
                ? 'bg-blue-700 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ml-1 ${
              viewMode === 'list'
                ? 'bg-blue-700 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <List className="w-3.5 h-3.5" /> List
          </button>
        </div>
      </div>

      {loadingLive && vehicles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[300px] flex flex-col items-center justify-center p-8">
          <div className="w-8 h-8 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm text-slate-500">Loading registered vehicles...</p>
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[360px] flex flex-col items-center justify-center text-center p-8">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
            <Car className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A]">No Vehicles Found</h2>
          <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
            {hasActiveFilters
              ? 'No vehicles matched your current search or filters.'
              : 'There are currently no vehicle records available for this franchise. New vehicles will appear here once customers book a service.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {list.map((b) => (
            <div key={b.id} className="bg-white rounded-xl border border-gray-200 hover:shadow-md transition p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="bg-blue-50 text-blue-700 p-2 rounded-lg">
                    <Car className="w-5 h-5" />
                  </div>
                  <span className="font-semibold text-blue-800 bg-blue-50 px-2.5 py-1 rounded-md text-xs tracking-wide font-mono">
                    {b.regNumber}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-gray-900">
                    {b.vehicleBrand} {b.vehicleModel} ({b.fuelType})
                  </h3>
                  {b.status && (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium shrink-0">
                      {b.status}
                    </span>
                  )}
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-gray-600">
                  <p className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="truncate">Owner: {b.customerName}</span>
                  </p>
                  {b.mobile && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                      <span>{b.mobile}</span>
                    </p>
                  )}
                  <p className="flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="truncate">Last: {b.serviceCategory}{b.date ? ` • ${b.date}` : ''}</span>
                  </p>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-3 mt-4">
                <button
                  type="button"
                  onClick={() => setSelectedVehicle(b)}
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-slate-50 text-xs font-semibold text-gray-500 uppercase">
                <th className="py-3 px-4">Vehicle & Reg No</th>
                <th className="py-3 px-4">Fuel</th>
                <th className="py-3 px-4">Owner & Contact</th>
                <th className="py-3 px-4">Last Service</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {list.map((b) => (
                <tr key={b.id} className="hover:bg-gray-50/70 transition">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="bg-blue-50 text-blue-700 p-1.5 rounded-lg shrink-0">
                        <Car className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-gray-900">{b.vehicleBrand} {b.vehicleModel}</div>
                        <span className="font-mono text-xs font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded">
                          {b.regNumber}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-gray-600">{b.fuelType || 'N/A'}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-gray-900">{b.customerName}</div>
                    <div className="text-xs text-gray-500">{b.mobile || 'N/A'}</div>
                  </td>
                  <td className="py-3.5 px-4 text-gray-600">
                    <div>{b.serviceCategory}</div>
                    {b.date && <div className="text-xs text-gray-400">{b.date}</div>}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                      {b.status || 'Completed'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedVehicle(b)}
                      className="bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium px-3.5 py-2 rounded-lg transition"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedVehicle && createPortal(
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelectedVehicle(null)}>
          <div className="bg-white rounded-2xl border border-gray-200 max-w-lg w-full p-6 space-y-5 shadow-xl max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-blue-50 text-blue-700 p-2.5 rounded-xl">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {selectedVehicle.vehicleBrand} {selectedVehicle.vehicleModel}
                  </h3>
                  <span className="font-mono text-xs font-semibold text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded">
                    {selectedVehicle.regNumber}
                  </span>
                </div>
              </div>
              <button type="button" onClick={() => setSelectedVehicle(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-gray-100 pt-4">
              <div className="space-y-1.5 text-sm">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Vehicle Information</h4>
                <p><span className="text-gray-500">Reg No:</span> <span className="font-medium text-gray-900">{selectedVehicle.regNumber}</span></p>
                <p><span className="text-gray-500">Brand/Model:</span> <span className="font-medium text-gray-900">{selectedVehicle.vehicleBrand} {selectedVehicle.vehicleModel}</span></p>
                <p><span className="text-gray-500">Fuel Type:</span> <span className="font-medium text-gray-900">{selectedVehicle.fuelType || 'N/A'}</span></p>
              </div>
              <div className="space-y-1.5 text-sm">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Customer Information</h4>
                <p><span className="text-gray-500">Name:</span> <span className="font-medium text-gray-900">{selectedVehicle.customerName}</span></p>
                <p><span className="text-gray-500">Mobile:</span> <span className="font-medium text-gray-900">{selectedVehicle.mobile || 'N/A'}</span></p>
                {selectedVehicle.email && <p><span className="text-gray-500">Email:</span> <span className="font-medium text-gray-900">{selectedVehicle.email}</span></p>}
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Service History ({selectedVehicle.history?.length || 1})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(selectedVehicle.history || [selectedVehicle]).map((h) => (
                  <div key={h.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-semibold text-gray-900">{h.serviceCategory}</div>
                      <div className="text-xs text-gray-500">{h.date || 'N/A'}</div>
                    </div>
                    <div className="text-right">
                      {h.amount != null && <div className="font-semibold text-gray-900">₹{h.amount}</div>}
                      <span className="text-xs font-medium text-blue-700">{h.status || 'Completed'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedVehicle(null)}
                className="bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export function InventoryPage() {
  const { data, addPart, updatePart, updatePartsRequest, updateExternalPurchase } = useFranchise();
  const [partName, setPartName] = useState('');
  const [qty, setQty] = useState(10);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!partName.trim()) return;
    addPart({ name: partName.trim(), partNo: `PRT-${Date.now().toString().slice(-4)}`, brand: 'OEM', category: 'General', qty: Number(qty), minQty: 5, price: 950, supplier: 'Metro Spares' });
    setPartName('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Spare Parts & Inventory</h1>
      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <input value={partName} onChange={(e) => setPartName(e.target.value)} placeholder="Part Name *" className="flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        <input type="number" value={qty} onChange={(e) => setQty(e.target.value)} className="w-28 px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium">+ Add Part</button>
      </form>

      <div className="grid sm:grid-cols-2 gap-4">
        {data.inventory.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex justify-between items-center">
            <div>
              <p className="font-medium text-sm text-[#0F172A]">{p.name}</p>
              <p className="text-xs text-slate-500">{p.partNo} • ₹{p.price} • Stock: <span className={p.qty <= p.minQty ? 'text-red-600 font-medium' : ''}>{p.qty}</span></p>
            </div>
            <button onClick={() => updatePart(p.id, { qty: p.qty + 5 })} className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-medium">+5 Stock</button>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-medium text-sm text-[#0F172A]">Technician Parts Requests</h2>
        {data.partsRequests.map((r) => (
          <div key={r.id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-xs">
            <span><strong>{r.id}</strong> • {r.partName} (x{r.qty}) by {r.technician} — <strong>{r.status}</strong></span>
            {r.status === 'Pending' && (
              <div className="flex gap-2">
                <button onClick={() => updatePartsRequest(r.id, 'Approved')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-medium">Approve</button>
                <button onClick={() => updatePartsRequest(r.id, 'Rejected')} className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-medium">Reject</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-medium text-sm text-[#0F172A]">Technician External Purchases</h2>
        {data.externalPurchases.map((e) => (
          <div key={e.id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-xs">
            <span><strong>{e.id}</strong> • {e.partName} (₹{e.amount}) at {e.shop} — <strong>{e.status}</strong></span>
            {e.status !== 'Reimbursed' && (
              <button onClick={() => updateExternalPurchase(e.id, 'Reimbursed')} className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-medium">Approve Reimbursement</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ServiceReportsPage() {
  const { data, updateJob } = useFranchise();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Service Reports</h1>
      <div className="space-y-3">
        {data.jobs.map((j) => (
          <div key={j.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex justify-between items-center">
            <div>
              <p className="font-medium text-sm text-[#0F172A]">{j.id} • {j.vehicle}</p>
              <p className="text-xs text-slate-500">Report Status: <strong>{j.reportStatus}</strong></p>
            </div>
            {j.reportStatus === 'Submitted' && (
              <div className="flex gap-2">
                <button onClick={() => updateJob(j.id, { reportStatus: 'Approved', status: 'Closed' })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button onClick={() => updateJob(j.id, { reportStatus: 'Corrections Requested' })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-medium">
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CustomerManagementPage() {
  const { data } = useFranchise();
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [filterBy, setFilterBy] = useState('all'); // 'all' | 'vehicles' | 'upcoming' | 'repeat'
  const [sortBy, setSortBy] = useState('visits'); // 'visits' | 'name' | 'latest'

  const customers = useMemo(() => {
    const map = new Map();
    (data.bookings || []).forEach((b) => {
      const key = `${(b.customerName || 'Customer').trim().toLowerCase()}_${(b.mobile || b.email || '').trim()}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: b.customerName || 'Customer',
          mobile: b.mobile || '—',
          email: b.email || '—',
          address: b.address || '',
          bookings: [],
          vehiclesMap: new Map(),
        });
      }
      const entry = map.get(key);
      entry.bookings.push(b);
      if (b.regNumber || b.vehicleModel) {
        const vKey = `${b.regNumber || ''}_${b.vehicleBrand || ''}_${b.vehicleModel || ''}`;
        if (!entry.vehiclesMap.has(vKey)) {
          entry.vehiclesMap.set(vKey, {
            brand: b.vehicleBrand || '',
            model: b.vehicleModel || 'Vehicle',
            regNumber: b.regNumber || '—',
            fuelType: b.fuelType || '—',
          });
        }
      }
    });

    return Array.from(map.values()).map((c) => {
      const sortedBookings = [...c.bookings].sort((a, b) =>
        String(b.date || '').localeCompare(String(a.date || ''))
      );
      const completed = sortedBookings.filter((b) =>
        ['completed', 'delivered'].includes(String(b.status || b.rawStatus || '').toLowerCase())
      );
      const upcoming = sortedBookings.filter((b) =>
        ['pending', 'confirmed', 'accepted', 'in_progress', 'in progress'].includes(
          String(b.status || b.rawStatus || '').toLowerCase()
        )
      );
      const latest = sortedBookings[0] || {};
      const lastCompleted = completed[0] || null;
      return {
        ...c,
        vehicles: Array.from(c.vehiclesMap.values()),
        totalVisits: c.bookings.length,
        completedCount: completed.length,
        upcomingCount: upcoming.length,
        lastVisitDate: latest.date || '—',
        lastServiceName: lastCompleted?.serviceName || latest.serviceName || 'General Service',
        status: upcoming.length > 0 ? 'Active Booking' : completed.length > 0 ? 'Completed' : 'Registered',
      };
    });
  }, [data.bookings]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = customers.filter((c) => {
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.vehicles.some((v) => v.regNumber.toLowerCase().includes(q));
      const matchesFilter =
        filterBy === 'all' ||
        (filterBy === 'vehicles' && c.vehicles.length > 0) ||
        (filterBy === 'upcoming' && c.upcomingCount > 0) ||
        (filterBy === 'repeat' && c.totalVisits > 1);
      return matchesQuery && matchesFilter;
    });

    if (sortBy === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'latest') {
      list = [...list].sort((a, b) => String(b.lastVisitDate).localeCompare(String(a.lastVisitDate)));
    } else {
      list = [...list].sort((a, b) => b.totalVisits - a.totalVisits);
    }
    return list;
  }, [customers, search, filterBy, sortBy]);

  const initials = (name) =>
    String(name || 'C')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold text-[#0F172A]">Customer Management</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold border border-blue-200">
                {customers.length} {customers.length === 1 ? 'Customer' : 'Customers'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Manage your franchise customers and their vehicle service records.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'grid' ? 'bg-[#2563EB] text-white shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'list' ? 'bg-[#2563EB] text-white shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              List
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, mobile, email, or vehicle reg..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <select
            value={filterBy}
            onChange={(e) => setFilterBy(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#0F172A] bg-white"
          >
            <option value="all">All Customers</option>
            <option value="vehicles">With Vehicles</option>
            <option value="upcoming">Upcoming Bookings</option>
            <option value="repeat">Multiple Visits</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#0F172A] bg-white"
          >
            <option value="visits">Sort: Most Visits</option>
            <option value="latest">Sort: Latest Visit</option>
            <option value="name">Sort: Name (A-Z)</option>
          </select>

          {(search || filterBy !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterBy('all');
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[320px] flex flex-col items-center justify-center text-center p-8">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
            <Users className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A]">No Customers Found</h2>
          <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
            {customers.length === 0
              ? 'There are currently no customer records available for this franchise. New customers will appear here once they book a service.'
              : 'No customers match your current search or filter criteria.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCustomers.map((c) => {
            const primaryVehicle = c.vehicles[0];
            return (
              <div
                key={c.key}
                className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 transition p-5 flex flex-col justify-between gap-4 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-blue-50 text-[#2563EB] font-bold text-sm flex items-center justify-center shrink-0 border border-blue-100">
                        {initials(c.name)}
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-[#0F172A]">{c.name}</h3>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          {c.totalVisits} {c.totalVisits === 1 ? 'Visit' : 'Visits'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-[#2563EB]">
                      {c.status}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
                      <span>{c.mobile}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
                      <span className="truncate">{c.email}</span>
                    </div>
                  </div>

                  {primaryVehicle && (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] truncate">
                        <Car className="w-3.5 h-3.5 text-[#2563EB] shrink-0" strokeWidth={1.75} />
                        {primaryVehicle.brand} {primaryVehicle.model}
                      </span>
                      <span className="font-mono text-[11px] text-slate-600 shrink-0">
                        {primaryVehicle.regNumber}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-slate-500">
                    <div>
                      <span className="block text-slate-400">Last Service</span>
                      <span className="font-semibold text-[#0F172A] truncate block">{c.lastServiceName}</span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Last Visit</span>
                      <span className="font-semibold text-[#0F172A]">{c.lastVisitDate}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(c)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                    View Details
                  </button>
                  {c.mobile && c.mobile !== '—' && (
                    <a
                      href={`tel:${c.mobile}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#2563EB]" strokeWidth={1.75} />
                      Call
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px]">
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Contact</th>
                <th className="py-3 px-4 font-semibold">Vehicles</th>
                <th className="py-3 px-4 font-semibold">Total Visits</th>
                <th className="py-3 px-4 font-semibold">Last Visit</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.map((c) => (
                <tr key={c.key} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-50 text-[#2563EB] font-bold text-xs flex items-center justify-center shrink-0">
                        {initials(c.name)}
                      </div>
                      <span className="font-bold text-[#0F172A]">{c.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    <div className="font-medium text-[#0F172A]">{c.mobile}</div>
                    <div className="text-[11px] text-slate-500">{c.email}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#0F172A]">{c.vehicles.length}</td>
                  <td className="py-3 px-4 font-semibold text-[#0F172A]">{c.totalVisits}</td>
                  <td className="py-3 px-4 text-slate-600">{c.lastVisitDate}</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#2563EB]">
                      {c.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(c)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Customer Details Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-blue-50 text-[#2563EB] font-bold flex items-center justify-center">
                  {initials(selectedCustomer.name)}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#0F172A]">{selectedCustomer.name}</h3>
                  <p className="text-xs text-slate-500">
                    {selectedCustomer.mobile} • {selectedCustomer.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-[#0F172A] uppercase tracking-wider text-[11px]">
                Registered Vehicles ({selectedCustomer.vehicles.length})
              </p>
              {selectedCustomer.vehicles.length === 0 ? (
                <p className="text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  No vehicles registered.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2">
                  {selectedCustomer.vehicles.map((v, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                    >
                      <span className="font-semibold text-[#0F172A]">
                        {v.brand} {v.model}
                      </span>
                      <span className="font-mono text-slate-600">{v.regNumber}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-[#0F172A] uppercase tracking-wider text-[11px]">
                Booking &amp; Service History ({selectedCustomer.bookings.length})
              </p>
              <div className="space-y-2">
                {selectedCustomer.bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-[#0F172A]">{b.serviceName || 'General Service'}</p>
                      <p className="text-slate-500">
                        {b.date} • {b.id} • {b.vehicleBrand} {b.vehicleModel} ({b.regNumber})
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-semibold text-[#0F172A] block">
                        {b.status}
                      </span>
                      {b.amount > 0 && (
                        <span className="text-[11px] font-bold text-[#2563EB] mt-1 block">
                          ₹{Number(b.amount).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
