import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { CreditCard, Plus, LayoutGrid, List, Trash2, Edit3, CheckCircle2, XCircle, RefreshCw, X, Search, Eye } from 'lucide-react';
import { api } from '@cccp/shared-ui';

function getToken() {
  const rawKeys = [
    sessionStorage.getItem('cccp_admin_session_v2'),
    localStorage.getItem('cccp_admin_session_v2'),
    localStorage.getItem('cccp_admin_token'),
    localStorage.getItem('cccp_token'),
    localStorage.getItem('token'),
  ];
  for (const val of rawKeys) {
    if (!val) continue;
    if (val.startsWith('{')) {
      try {
        const parsed = JSON.parse(val);
        if (parsed?.token) return parsed.token;
        if (parsed?.accessToken) return parsed.accessToken;
      } catch {
        continue;
      }
    } else {
      return val;
    }
  }
  return '';
}

export function MembershipAdminPanel({ role = 'admin' }) {
  const [plans, setPlans] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('plans');
  const [membershipViewMode, setMembershipViewMode] = useState('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingPlan, setEditingPlan] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailMembership, setDetailMembership] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    duration: '1',
    durationUnit: 'months',
    exteriorWash: '3',
    interiorCleaning: '0',
    priorityBooking: false,
    isActive: true,
    termsAndConditions: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const [pRes, bRes, mRes, rRes] = await Promise.all([
        api.get('/admin/membership-plans').catch(() => null),
        api.get('/supervisor/membership-bookings').catch(() => null),
        api.get('/admin/memberships').catch(() => null),
        api.get('/admin/membership-redemptions').catch(() => null),
      ]);
      const pJson = pRes?.success !== undefined ? pRes : pRes?.data;
      const bJson = bRes?.success !== undefined ? bRes : bRes?.data;
      const mJson = mRes?.success !== undefined ? mRes : mRes?.data;
      const rJson = rRes?.success !== undefined ? rRes : rRes?.data;
      if (pJson?.success) setPlans(Array.isArray(pJson.data) ? pJson.data : []);
      if (bJson?.success) setBookings(Array.isArray(bJson.data) ? bJson.data : []);
      if (mJson?.success) setMemberships(Array.isArray(mJson.data) ? mJson.data : []);
      if (rJson?.success) setRedemptions(Array.isArray(rJson.data) ? rJson.data : []);
    } catch {
      setErr('Unable to load membership data.');
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openAdd = () => {
    setEditingPlan(null);
    setForm({
      name: '',
      description: '',
      price: '',
      duration: '1',
      durationUnit: 'months',
      exteriorWash: '3',
      interiorCleaning: '0',
      priorityBooking: false,
      isActive: true,
      termsAndConditions: 'Valid at all participating CCCP hubs for the registered vehicle.',
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingPlan(p);
    setForm({
      name: p.name || '',
      description: p.description || '',
      price: String(p.price ?? ''),
      duration: String(p.duration ?? 1),
      durationUnit: p.durationUnit || 'months',
      exteriorWash: String(p.serviceCredits?.exteriorWash ?? 0),
      interiorCleaning: String(p.serviceCredits?.interiorCleaning ?? 0),
      priorityBooking: Boolean(p.priorityBooking),
      isActive: Boolean(p.isActive),
      termsAndConditions: p.termsAndConditions || '',
    });
    setModalOpen(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      const token = getToken();
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        duration: Number(form.duration),
        durationUnit: form.durationUnit,
        serviceCredits: {
          exteriorWash: Number(form.exteriorWash) || 0,
          interiorCleaning: Number(form.interiorCleaning) || 0,
        },
        priorityBooking: Boolean(form.priorityBooking),
        isActive: Boolean(form.isActive),
        termsAndConditions: form.termsAndConditions,
      };
      const url = editingPlan
        ? `/admin/membership-plans/${editingPlan._id}`
        : '/admin/membership-plans';
      const res = editingPlan ? await api.put(url, payload) : await api.post(url, payload);
      const json = res?.success !== undefined ? res : res?.data;
      if (!json?.success) {
        setErr(json?.message || 'Failed to save plan');
        return;
      }
      setModalOpen(false);
      setMsg(editingPlan ? 'Membership plan updated.' : 'Membership plan created.');
      await loadAll();
    } catch {
      setErr('Network error while saving plan.');
    } finally {
      setSaving(false);
    }
  };

  const togglePlanStatus = async (p) => {
    if (p.isActive && !window.confirm(`Deactivate "${p.name}"? Customers will no longer be able to purchase this plan, though existing memberships remain valid.`)) {
      return;
    }
    setErr('');
    setMsg('');
    try {
      const res = await api.patch(`/admin/membership-plans/${p._id}/status`, { isActive: !p.isActive });
      const json = res?.success !== undefined ? res : res?.data;
      if (!json?.success) {
        setErr(json?.message || 'Failed to update plan status.');
        return;
      }
      setMsg(`Plan "${p.name}" ${!p.isActive ? 'activated' : 'deactivated'} successfully.`);
      await loadAll();
    } catch (e) {
      setErr(e?.message || 'Failed to update plan status.');
    }
  };

  const approveBooking = async (b) => {
    const token = getToken();
    const res = await fetch(`/api/v1/membership-bookings/${b._id}/approve`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      setMsg(`Approved ${b.bookingId} and deducted 1 credit.`);
      await loadAll();
    } else {
      setErr(json?.message || 'Failed to approve booking.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Plan
          </button>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{err}</div>}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Plans</p>
          <p className="text-2xl font-extrabold text-[#0F172A] mt-1">{plans.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Active Memberships</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            {memberships.filter((m) => {
              const rem = (m.remainingCredits?.exteriorWash ?? 0) + (m.remainingCredits?.interiorCleaning ?? 0);
              const exp = m.expiryDate || m.endDate ? new Date(m.expiryDate || m.endDate).getTime() : Infinity;
              return m.status === 'Active' && rem > 0 && exp > Date.now();
            }).length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Membership Bookings</p>
          <p className="text-2xl font-extrabold text-indigo-600 mt-1">{bookings.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Redemptions</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{redemptions.length}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex flex-wrap gap-2">
        {[
          { id: 'plans', label: `Plans (${plans.length})` },
          { id: 'memberships', label: `Customer Memberships (${memberships.length})` },
          {
            id: 'pending_renewal',
            label: `Pending Renewal (${memberships.filter((m) => {
              const rem = (m.remainingCredits?.exteriorWash ?? 0) + (m.remainingCredits?.interiorCleaning ?? 0);
              const exp = m.expiryDate || m.endDate ? new Date(m.expiryDate || m.endDate).getTime() : NaN;
              const expiredOrSoon = Number.isFinite(exp) && exp <= Date.now() + 6 * 24 * 60 * 60 * 1000;
              return rem <= 0 || expiredOrSoon || m.status === 'Expired' || m.status === 'Exhausted';
            }).length})`,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
              tab === t.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
        </div>
        {tab === 'memberships' && (
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setMembershipViewMode('grid')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                membershipViewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Grid
            </button>
            <button
              type="button"
              onClick={() => setMembershipViewMode('list')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                membershipViewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>
        )}
      </div>

      {(tab === 'memberships' || tab === 'pending_renewal') && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            placeholder="Search by Membership ID, customer name, or plan..."
            className="w-full pl-9 pr-9 py-2 text-xs bg-white border border-gray-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B49DF]/20 focus:border-[#3B49DF]"
          />
          {memberSearch && (
            <button
              type="button"
              onClick={() => setMemberSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-slate-500">Loading...</p>
      ) : tab === 'plans' ? (
        plans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <CreditCard className="w-8 h-8 text-indigo-500 mx-auto" />
            <h3 className="text-sm font-semibold text-[#0F172A]">No membership plans found</h3>
            <p className="text-xs text-slate-500">Click &apos;+ Add Plan&apos; to create your first membership plan.</p>
          </div>
        ) : (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search plans by name or price..."
                className="w-full pl-9 pr-9 py-2 text-xs bg-white border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B49DF]/20 focus:border-[#3B49DF]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active' },
                { id: 'deactivated', label: 'Deactivated' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    statusFilter === f.id
                      ? 'bg-[#3B49DF] text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const q = searchQuery.trim().toLowerCase();
            const filteredPlans = plans.filter((p) => {
              if (statusFilter === 'active' && !p.isActive) return false;
              if (statusFilter === 'deactivated' && p.isActive) return false;
              if (!q) return true;
              const nameMatch = String(p.name || '').toLowerCase().includes(q);
              const durationMatch = `${p.duration ?? ''} ${p.durationUnit ?? ''}`.toLowerCase().includes(q);
              const priceMatch = String(p.price ?? '').toLowerCase().includes(q);
              return nameMatch || durationMatch || priceMatch;
            });

            if (filteredPlans.length === 0) {
              return (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                  <CreditCard className="w-8 h-8 text-slate-400 mx-auto" />
                  <h3 className="text-sm font-semibold text-[#0F172A]">No membership plans match your filters</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                    }}
                    className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#3B49DF] text-white hover:opacity-95"
                  >
                    Reset Filters
                  </button>
                </div>
              );
            }

            return (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPlans.map((p) => (
            <div key={p._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#0F172A] flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                    {p.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{p.duration} {p.durationUnit}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {p.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0F172A]">₹{Number(p.price).toLocaleString('en-IN')}</p>
              <p className="text-xs text-slate-600">
                Exterior Washes: <strong>{p.serviceCredits?.exteriorWash ?? 0}</strong> • Interior Cleaning: <strong>{p.serviceCredits?.interiorCleaning ?? 0}</strong>
              </p>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => togglePlanStatus(p)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {p.isActive ? 'Deactivate' : 'Activate'}
                </button>
                {!p.isActive && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className="inline-flex items-center gap-1 border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              </div>
            </div>
          ))}
              </div>
            );
          })()}
        </div>
        )
      ) : tab === 'pending_renewal' ? (
        (() => {
          const renewalList = memberships.filter((m) => {
            const rem = (m.remainingCredits?.exteriorWash ?? 0) + (m.remainingCredits?.interiorCleaning ?? 0);
            const exp = m.expiryDate || m.endDate ? new Date(m.expiryDate || m.endDate).getTime() : NaN;
            const expiredOrSoon = Number.isFinite(exp) && exp <= Date.now() + 6 * 24 * 60 * 60 * 1000;
            if (!(rem <= 0 || expiredOrSoon || m.status === 'Expired' || m.status === 'Exhausted')) return false;
            const q = memberSearch.trim().toLowerCase();
            if (!q) return true;
            const idStr = String(m.membershipId || m._id || '').toLowerCase();
            const custStr = String(m.customerId?.name || m.customerName || '').toLowerCase();
            const planStr = String(m.planSnapshot?.name || m.planId?.name || m.planName || '').toLowerCase();
            const stStr = (rem <= 0 || (Number.isFinite(exp) && exp < Date.now())) ? 'expired / exhausted' : 'expiring soon';
            return idStr.includes(q) || custStr.includes(q) || planStr.includes(q) || stStr.includes(q);
          });
          return renewalList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">{memberSearch.trim() ? 'No matching memberships found' : 'No Pending Renewals'}</p>
              <p className="text-xs text-slate-500">{memberSearch.trim() ? 'Try a different search term or clear the filter.' : 'All customer memberships that are expired or expiring within 6 days will appear here.'}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100/80 text-gray-700 uppercase text-sm font-bold tracking-wider whitespace-nowrap">
                    <tr>
                      <th className="py-3.5 px-5 text-center font-bold w-16 whitespace-nowrap">S.NO</th>
                      <th className="py-3.5 px-5 text-left font-bold whitespace-nowrap">Membership ID</th>
                      <th className="py-3.5 px-5 text-left font-bold whitespace-nowrap">Customer</th>
                      <th className="py-3.5 px-5 text-left font-bold whitespace-nowrap">Plan Name</th>
                      <th className="py-3.5 px-5 text-left font-bold whitespace-nowrap">Remaining Washes</th>
                      <th className="py-3.5 px-5 text-left font-bold whitespace-nowrap">Expiry Date</th>
                      <th className="py-3.5 px-5 text-left font-bold whitespace-nowrap">Status</th>
                      <th className="py-3.5 px-5 text-right font-bold whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {renewalList.map((m, idx) => {
                      const remExt = m.remainingCredits?.exteriorWash ?? 0;
                      const remInt = m.remainingCredits?.interiorCleaning ?? 0;
                      const expDate = m.expiryDate || m.endDate ? new Date(m.expiryDate || m.endDate) : null;
                      const isExpired = expDate ? expDate.getTime() < Date.now() : false;
                      const isExhausted = remExt <= 0 && remInt <= 0;
                      const statusText = isExpired || isExhausted ? 'Expired / Exhausted' : 'Expiring Soon';
                      const badgeCls = isExpired || isExhausted ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-amber-50 text-amber-700 border border-amber-200';
                      const phone = m.customerId?.phone || m.customerId?.mobile || '';
                      return (
                        <tr key={m._id || m.id} className="border-b border-gray-100 hover:bg-gray-50/80 transition-colors">
                          <td className="py-4 px-5 text-center font-semibold text-slate-500 w-16 whitespace-nowrap">{idx + 1}</td>
                          <td className="py-4 px-5 font-mono font-bold text-[#0F172A] whitespace-nowrap">{m.membershipId || m._id}</td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            <p className="font-semibold text-slate-800">{m.customerId?.name || m.customerName || 'Customer'}</p>
                            {phone ? <p className="text-[11px] text-slate-500">{phone}</p> : null}
                          </td>
                          <td className="py-4 px-5 font-semibold text-slate-700 whitespace-nowrap">{m.planSnapshot?.name || m.planId?.name || m.planName || 'Membership'}</td>
                          <td className={`py-4 px-5 font-semibold whitespace-nowrap ${isExhausted ? 'text-red-600' : 'text-slate-700'}`}>
                            {remExt} Ext / {remInt} Int
                          </td>
                          <td className="py-4 px-5 text-slate-600 whitespace-nowrap">
                            {expDate ? expDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] whitespace-nowrap ${badgeCls}`}>
                              {statusText}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailMembership(m);
                              }}
                              className="inline-flex items-center gap-1.5 whitespace-nowrap border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 rounded-lg px-3 py-1.5 text-xs font-medium transition"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()
      ) : tab === 'bookings' ? (
        <div className="space-y-2">
          {bookings.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center bg-white rounded-2xl border">No membership bookings yet.</p>
          ) : tab === 'redemptions' ? (
        <div className="space-y-2">
          {redemptions.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center bg-white rounded-2xl border">No redemptions recorded yet.</p>
          ) : (
            redemptions.map((r) => (
              <div key={r._id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#0F172A]">{r.redemptionId} • {r.membershipId?.membershipId || ''}</p>
                  <p className="text-slate-500">
                    {r.customerId?.name || 'Customer'} • {r.creditCategory} (-{r.creditsDeducted} credit) • {r.franchiseId?.workshopName || ''}
                  </p>
                </div>
                <span className="text-slate-500">{r.approvedAt ? new Date(r.approvedAt).toLocaleDateString() : ''}</span>
              </div>
            ))
          )}
        </div>
      ) : (
            bookings.map((b) => (
              <div key={b._id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#0F172A]">{b.bookingId} • {b.serviceName}</p>
                  <p className="text-slate-500">
                    {b.customerId?.name || 'Customer'} • {b.membershipId?.membershipId || ''} • Status: <strong>{b.bookingStatus}</strong>
                  </p>
                </div>
                {b.bookingStatus === 'Pending Supervisor Approval' && (
                  <button
                    type="button"
                    onClick={() => approveBooking(b)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve Completion
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : tab === 'redemptions' ? (
        <div className="space-y-2">
          {redemptions.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center bg-white rounded-2xl border">No redemptions recorded yet.</p>
          ) : (
            redemptions.map((r) => (
              <div key={r._id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#0F172A]">{r.redemptionId} • {r.membershipId?.membershipId || ''}</p>
                  <p className="text-slate-500">
                    {r.customerId?.name || 'Customer'} • {r.creditCategory} (-{r.creditsDeducted} credit) • {r.franchiseId?.workshopName || ''}
                  </p>
                </div>
                <span className="text-slate-500">{r.approvedAt ? new Date(r.approvedAt).toLocaleDateString() : ''}</span>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {memberships.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">No Customer Memberships Found</p>
              <p className="text-xs text-slate-500">Customers who activate a Car Wash Membership will appear here with their plan, remaining credits, and status.</p>
            </div>
          ) : membershipViewMode === 'grid' ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {memberships.map((m) => {
                const remExt = m.remainingCredits?.exteriorWash ?? 0;
                const remInt = m.remainingCredits?.interiorCleaning ?? 0;
                const exp = m.expiryDate || m.endDate ? new Date(m.expiryDate || m.endDate).getTime() : NaN;
                const isExpired = (Number.isFinite(exp) && exp < Date.now()) || m.status === 'Expired';
                const isExhausted = remExt <= 0 && remInt <= 0;
                const statusLabel = isExpired ? 'Expired' : isExhausted ? 'Pending Renewal' : (m.status || 'Active');
                const badgeCls = isExpired || isExhausted ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                return (
                  <div key={m._id} className="bg-white rounded-xl border border-gray-200 p-4 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-xs text-indigo-600">{m.membershipId}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeCls}`}>{statusLabel}</span>
                    </div>
                    <div>
                      <p className="font-bold text-sm text-[#0F172A]">{m.planSnapshot?.name || m.planName || 'Membership'}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{m.customerId?.name || m.customerName || 'Customer'} {m.customerId?.phone || m.customerId?.mobile ? `(${m.customerId?.phone || m.customerId?.mobile})` : ''}</p>
                    </div>
                    <p className="text-xs font-semibold text-slate-700">Remaining: {remExt} Ext / {remInt} Int</p>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setDetailMembership(m); }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-600 text-indigo-600 hover:bg-indigo-50 text-xs font-semibold transition"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Details
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100/80 text-gray-700 uppercase text-sm font-bold tracking-wider">
                    <tr>
                      <th className="py-3.5 px-5 text-center font-bold w-16">S.NO</th>
                      <th className="py-3.5 px-5 text-left font-bold">Membership ID</th>
                      <th className="py-3.5 px-5 text-left font-bold">Plan Name</th>
                      <th className="py-3.5 px-5 text-left font-bold">Customer</th>
                      <th className="py-3.5 px-5 text-left font-bold">Remaining Washes</th>
                      <th className="py-3.5 px-5 text-left font-bold">Status</th>
                      <th className="py-3.5 px-5 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberships.filter((m) => {
                      const q = memberSearch.trim().toLowerCase();
                      if (!q) return true;
                      const remExt = m.remainingCredits?.exteriorWash ?? 0;
                      const remInt = m.remainingCredits?.interiorCleaning ?? 0;
                      const exp = m.expiryDate || m.endDate ? new Date(m.expiryDate || m.endDate).getTime() : NaN;
                      const st = ((Number.isFinite(exp) && exp < Date.now()) || m.status === 'Expired') ? 'expired' : (remExt <= 0 && remInt <= 0) ? 'pending renewal' : String(m.status || 'active').toLowerCase();
                      return String(m.membershipId || '').toLowerCase().includes(q)
                        || String(m.customerId?.name || m.customerName || '').toLowerCase().includes(q)
                        || String(m.planSnapshot?.name || m.planName || '').toLowerCase().includes(q)
                        || st.includes(q);
                    }).map((m, idx) => {
                      const remExt = m.remainingCredits?.exteriorWash ?? 0;
                      const remInt = m.remainingCredits?.interiorCleaning ?? 0;
                      const exp = m.expiryDate || m.endDate ? new Date(m.expiryDate || m.endDate).getTime() : NaN;
                      const isExpired = (Number.isFinite(exp) && exp < Date.now()) || m.status === 'Expired';
                      const isExhausted = remExt <= 0 && remInt <= 0;
                      const statusLabel = isExpired ? 'Expired' : isExhausted ? 'Pending Renewal' : (m.status || 'Active');
                      const badgeCls = isExpired || isExhausted ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                      return (
                        <tr key={m._id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="p-3 text-center font-semibold text-slate-500 w-16">{idx + 1}</td>
                          <td className="p-3 font-mono font-bold text-[#0F172A]">{m.membershipId}</td>
                          <td className="p-3 font-semibold text-slate-700">{m.planSnapshot?.name || m.planName || 'Membership'}</td>
                          <td className="p-3 text-slate-600">{m.customerId?.name || m.customerName || 'Customer'} {m.customerId?.phone || m.customerId?.mobile ? `(${m.customerId?.phone || m.customerId?.mobile})` : ''}</td>
                          <td className="p-3 font-semibold text-slate-700">{remExt} Ext / {remInt} Int</td>
                          <td className="p-3">
                            <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${badgeCls}`}>{statusLabel}</span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setDetailMembership(m); }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-600 text-indigo-600 hover:bg-indigo-50 text-xs font-medium transition"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => !deleting && setDeleteTarget(null)}>
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[#0F172A]">Delete Membership Plan?</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to permanently delete &apos;{deleteTarget.name}&apos;? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  setErr('');
                  setMsg('');
                  try {
                    const res = await api.delete(`/admin/membership-plans/${deleteTarget._id}`);
                    const json = res?.success !== undefined ? res : res?.data;
                    if (!json?.success) {
                      setErr(json?.message || 'Failed to delete plan.');
                      setDeleteTarget(null);
                      return;
                    }
                    setPlans((prev) => prev.filter((item) => item._id !== deleteTarget._id));
                    setMsg(`Plan "${deleteTarget.name}" deleted.`);
                    setDeleteTarget(null);
                  } catch (e) {
                    setErr(e?.message || 'Failed to delete plan.');
                    setDeleteTarget(null);
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {detailMembership && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setDetailMembership(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-base text-[#0F172A]">{detailMembership.membershipId}</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/25 border border-amber-400 text-amber-900 text-xs font-bold">
                    {detailMembership.status || 'Active'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Plan: {detailMembership.planSnapshot?.name || detailMembership.planName || 'Membership'}
                </p>
              </div>
              <button type="button" onClick={() => setDetailMembership(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Customer & Vehicle</p>
                <p><span className="text-slate-500">Name:</span> <span className="font-semibold text-slate-900">{detailMembership.customerId?.name || detailMembership.customerName || 'N/A'}</span></p>
                <p><span className="text-slate-500">Phone:</span> <span className="font-semibold text-slate-900">{detailMembership.customerId?.phone || detailMembership.customerId?.mobile || 'N/A'}</span></p>
                <p><span className="text-slate-500">Email:</span> <span className="font-semibold text-slate-900">{detailMembership.customerId?.email || 'N/A'}</span></p>
                <p>
                  <span className="text-slate-500">Vehicle:</span>{' '}
                  <span className="font-semibold text-slate-900">
                    {detailMembership.vehicleSnapshot?.regNumber
                      ? `${detailMembership.vehicleSnapshot.brand || ''} ${detailMembership.vehicleSnapshot.model || ''} (${detailMembership.vehicleSnapshot.regNumber})`.trim()
                      : 'N/A'}
                  </span>
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Plan & Usage</p>
                <p><span className="text-slate-500">Start Date:</span> <span className="font-semibold text-slate-900">{detailMembership.activationDate ? new Date(detailMembership.activationDate).toLocaleDateString('en-IN') : 'N/A'}</span></p>
                <p><span className="text-slate-500">Expiry Date:</span> <span className="font-semibold text-slate-900">{detailMembership.expiryDate ? new Date(detailMembership.expiryDate).toLocaleDateString('en-IN') : 'N/A'}</span></p>
                <p>
                  <span className="text-slate-500">Exterior Washes:</span>{' '}
                  <span className="font-semibold text-slate-900">
                    {detailMembership.remainingCredits?.exteriorWash ?? 0} / {detailMembership.totalCredits?.exteriorWash ?? 0} remaining
                  </span>
                </p>
                <p>
                  <span className="text-slate-500">Interior Cleanings:</span>{' '}
                  <span className="font-semibold text-slate-900">
                    {detailMembership.remainingCredits?.interiorCleaning ?? 0} / {detailMembership.totalCredits?.interiorCleaning ?? 0} remaining
                  </span>
                </p>
                <p><span className="text-slate-500">Amount Paid:</span> <span className="font-semibold text-slate-900">₹{detailMembership.planSnapshot?.price ?? 0}</span></p>
                <p><span className="text-slate-500">Transaction ID:</span> <span className="font-mono font-semibold text-slate-900">{detailMembership.paymentTransactionId || 'N/A'}</span></p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailMembership(null)}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSavePlan} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-[#0F172A]">{editingPlan ? 'Edit Membership Plan' : 'Add Membership Plan'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="font-semibold block mb-1">Plan Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Price (₹) *</label>
                <input required type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Duration (Months) *</label>
                <input required type="number" min="1" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Exterior Wash Credits</label>
                <input type="number" min="0" value={form.exteriorWash} onChange={(e) => setForm({ ...form, exteriorWash: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Interior Cleaning Credits</label>
                <input type="number" min="0" value={form.interiorCleaning} onChange={(e) => setForm({ ...form, interiorCleaning: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div className="col-span-2">
                <label className="font-semibold block mb-1">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                {saving ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
