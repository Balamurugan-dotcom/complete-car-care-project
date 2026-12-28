import React, { useEffect, useState, useCallback } from 'react';
import { CreditCard, Search, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

function getToken() {
  return sessionStorage.getItem('cccp_franchise_session_v2') || localStorage.getItem('token') || '';
}

export function MembershipPlansPage() {
  const [query, setQuery] = useState('');
  const [verified, setVerified] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');

  const handleBookingAction = async (bookingId, action) => {
    setActionMsg('');
    setActionErr('');
    try {
      const token = getToken();
      const res = await fetch(`/api/v1/membership-bookings/${bookingId}/${action}`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setActionErr(json?.message || `Failed to ${action}`);
        return;
      }
      setActionMsg(json.message || 'Updated successfully');
      await loadBookings();
    } catch {
      setActionErr('Network error while updating booking');
    }
  };

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const token = getToken();
      const res = await fetch('/api/v1/franchise/membership-bookings', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setBookings(Array.isArray(json.data) ? json.data : []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setVerifying(true);
    setVerifyError('');
    setVerified(null);
    try {
      const token = getToken();
      const res = await fetch('/api/v1/memberships/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query: query.trim() }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setVerifyError(json?.message || 'Membership not found.');
        return;
      }
      setVerified(json.data);
    } catch {
      setVerifyError('Unable to verify membership.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Membership Plans &amp; Verification</h1>
          <p className="text-sm text-slate-500">Verify customer memberships by ID, QR token, or mobile and track center bookings.</p>
        </div>
        <button
          type="button"
          onClick={loadBookings}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Verify Membership */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#2563EB]" />
          Verify Customer Membership
        </h2>
        <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Membership ID (MEM-...), QR Token, or Mobile Number..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={verifying}
            className="px-5 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {verifying ? 'Verifying...' : 'Verify Membership'}
          </button>
        </form>

        {verifyError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{verifyError}</span>
          </div>
        )}

        {verified && (
          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#0F172A] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {verified.membershipId} — {verified.planSnapshot?.name || 'Membership'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                {verified.status}
              </span>
            </div>
            <p className="text-slate-600">
              Customer: <strong>{verified.customerId?.name || 'N/A'}</strong> ({verified.customerId?.mobile || 'N/A'}) •
              Vehicle: <strong>{verified.vehicleSnapshot?.regNumber || 'N/A'}</strong>
            </p>
            <p className="text-slate-600">
              Remaining Credits: <strong>{verified.remainingCredits?.exteriorWash ?? 0} Exterior Wash</strong> •{' '}
              <strong>{verified.remainingCredits?.interiorCleaning ?? 0} Interior Cleaning</strong> •
              Expires: <strong>{verified.expiryDate ? new Date(verified.expiryDate).toLocaleDateString() : 'N/A'}</strong>
            </p>
          </div>
        )}
      </div>

      {/* Membership Bookings */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <h2 className="text-sm font-bold text-[#0F172A]">Membership Bookings ({bookings.length})</h2>
        {actionMsg && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{actionMsg}</div>}
        {actionErr && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">{actionErr}</div>}
        {loading ? (
          <p className="text-xs text-slate-500">Loading membership bookings...</p>
        ) : bookings.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No membership bookings assigned to your center yet.</p>
        ) : (
          <div className="space-y-2">
            {bookings.map((b) => {
              const st = b.status || b.bookingStatus || 'Confirmed';
              return (
                <div key={b._id} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-[#0F172A]">{b.bookingId} • {b.serviceName || b.washType || 'Car Wash'}</p>
                    <p className="text-slate-500">
                      {b.customerId?.name || 'Customer'} ({b.customerId?.mobile || ''}) • {b.membershipId?.membershipId || ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">{st}</span>
                    {st === 'Confirmed' && (
                      <button type="button" onClick={() => handleBookingAction(b._id, 'verify-qr')} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-semibold hover:bg-amber-100">
                        Verify QR
                      </button>
                    )}
                    {(st === 'Confirmed' || st === 'QR Verified') && (
                      <button type="button" onClick={() => handleBookingAction(b._id, 'start-service')} className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold hover:bg-indigo-100">
                        Start Service
                      </button>
                    )}
                    {st !== 'Completed' && st !== 'Cancelled' && (
                      <button type="button" onClick={() => handleBookingAction(b._id, 'complete-service')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700">
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
