import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Car,
  CarFront,
  ClipboardList,
  Clock,
  ShieldCheck,
  Calendar,
  Wrench,
  CheckCircle2,
  Bell,
  Shield,
  Droplets,
  Battery,
  CircleDot,
  Wind,
  PhoneCall,
  Download,
  RefreshCw,
  QrCode,
  Tag,
  ArrowRight,
  X,
  CreditCard,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';
import EmergencyAssistanceSection from '../components/EmergencyAssistanceSection';

const MEMBERSHIP_PLANS = [
  {
    id: 'basic',
    name: 'Basic',
    price: 499,
    durationMonths: 1,
    durationLabel: '1 Month',
    totalCredits: 3,
    summary: '3 Exterior Washes',
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 999,
    durationMonths: 3,
    durationLabel: '3 Months',
    totalCredits: 8,
    summary: '6 Exterior Washes & 2 Interior Cleaning Sessions',
  },
  {
    id: 'annual',
    name: 'Annual',
    price: 2999,
    durationMonths: 12,
    durationLabel: '12 Months',
    totalCredits: 30,
    summary: '24 Exterior Washes & 6 Interior Cleaning Sessions',
  },
];

const EXTRA_SERVICES = [
  { title: 'Car Wash', desc: 'Foam wash & exterior shine', icon: Droplets },
  { title: 'Car Detailing', desc: 'Deep interior & ceramic care', icon: Car },
  { title: 'Battery Replacement', desc: 'OEM battery & load test', icon: Battery },
  { title: 'Tyre Replacement', desc: 'Alignment, balancing & tyres', icon: CircleDot },
  { title: 'Windshield Repair', desc: 'Glass replacement & sealing', icon: Shield },
  { title: 'AC Maintenance', desc: 'Gas recharge & cooling check', icon: Wind },
  { title: 'Roadside Assistance', desc: '24/7 emergency towing & jumpstart', icon: PhoneCall },
];

export default function DashboardPage() {
  const { customer, vehicles, bookings, notifications, membershipPlans, myMemberships, purchaseMembership } = useCustomer();

  const activeBackendMembership = useMemo(() => {
    const active = (myMemberships || []).find((m) => m.status === 'Active') || (myMemberships || [])[0];
    if (!active) return null;
    const total = Number(active.totalCredits?.exteriorWash || 0) + Number(active.totalCredits?.interiorCleaning || 0);
    const used = Number(active.usedCredits?.exteriorWash || 0) + Number(active.usedCredits?.interiorCleaning || 0);
    return {
      id: active.membershipId || active._id,
      _id: active._id,
      planId: active.planId,
      planName: active.planSnapshot?.name || 'Membership',
      price: active.planSnapshot?.price || 0,
      summary: (active.planSnapshot?.benefits || []).join(' • '),
      purchaseDate: active.purchaseDate ? String(active.purchaseDate).slice(0, 10) : '',
      expiryDate: active.expiryDate ? String(active.expiryDate).slice(0, 10) : '',
      totalCredits: total,
      usedCredits: used,
      status: active.status || 'Active',
    };
  }, [myMemberships]);

  const membership = activeBackendMembership;
  const [showAllPlans, setShowAllPlans] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [previewPlan, setPreviewPlan] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [gatewayMethod, setGatewayMethod] = useState('UPI');
  const [gatewayProcessing, setGatewayProcessing] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const upcomingBookings = useMemo(
    () => bookings.filter((b) => ['Confirmed', 'Pending', 'Assigned'].includes(b.status)),
    [bookings]
  );
  const inProgressBookings = useMemo(
    () => bookings.filter((b) => b.status === 'In Progress' || b.status === 'QC Inspection'),
    [bookings]
  );
  const completedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'Completed' || b.status === 'Delivered'),
    [bookings]
  );

  const handleActivateMembership = async (plan) => {
    setGatewayProcessing(true);
    try {
      const matchedBackendPlan = (membershipPlans || []).find(
        (p) => p._id === plan.id || String(p.name || '').toLowerCase() === String(plan.name || '').toLowerCase()
      );
      const targetPlanId = matchedBackendPlan?._id || plan.id;
      const result = await purchaseMembership(targetPlanId, vehicles?.[0]?.id || null, gatewayMethod);
      if (!result?.success) {
        showToast(result?.message || 'Unable to activate membership right now.');
        return;
      }
      setShowPaymentModal(false);
      setSelectedPlan(null);
      showToast(`${plan.name} Car Wash Membership activated! ID: ${result.data?.membershipId || ''}`);
    } finally {
      setGatewayProcessing(false);
    }
  };

  const handleDownloadCard = () => {
    if (!membership) return;
    const W = 1200;
    const H = 680;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const roundRect = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    // Card background gradient
    roundRect(0, 0, W, H, 44);
    ctx.clip();
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0B162C');
    grad.addColorStop(0.55, '#1D4ED8');
    grad.addColorStop(1, '#2563EB');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Decorative gold accent arc (top-left)
    ctx.fillStyle = 'rgba(245, 197, 66, 0.92)';
    ctx.beginPath();
    ctx.arc(80, 90, 210, 0, Math.PI * 2);
    ctx.fill();

    // Soft glass glow (bottom-right)
    const glow = ctx.createRadialGradient(W - 140, H - 100, 30, W - 140, H - 100, 340);
    glow.addColorStop(0, 'rgba(255,255,255,0.22)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Top-right status pill
    const statusText = String(membership.status || 'Active').toUpperCase();
    roundRect(W - 230, 56, 170, 50, 25);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ECFDF5';
    ctx.font = '700 20px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(statusText, W - 145, 88);
    ctx.textAlign = 'left';

    // Gold pill badge
    roundRect(68, 120, 340, 48, 24);
    ctx.fillStyle = '#EAB308';
    ctx.fill();
    ctx.fillStyle = '#171717';
    ctx.font = '800 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('CCCP DIGITAL WASH PASS', 98, 151);

    // Plan name
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 62px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`${membership.planName} Plan`, 68, 248);

    // Summary / Credits line
    const remaining = Math.max(0, Number(membership.totalCredits || 0) - Number(membership.usedCredits || 0));
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText(
      membership.summary || `${remaining} of ${membership.totalCredits || 0} Wash Credits Remaining`,
      68,
      298
    );

    // Divider line
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(68, 430);
    ctx.lineTo(W - 68, 430);
    ctx.stroke();

    // Right QR Card box
    roundRect(W - 290, 185, 222, 222, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Deterministic crisp QR pattern based on membership.id
    const seedStr = String(membership.id || 'CCCP');
    let seed = 0;
    for (let i = 0; i < seedStr.length; i += 1) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    const grid = 9;
    const cell = 14;
    const startX = W - 290 + (222 - grid * cell) / 2;
    const startY = 185 + 24;
    ctx.fillStyle = '#0F172A';
    for (let r = 0; r < grid; r += 1) {
      for (let c = 0; c < grid; c += 1) {
        const isCorner = (r < 3 && c < 3) || (r < 3 && c >= grid - 3) || (r >= grid - 3 && c < 3);
        const hash = ((seed ^ (r * 73 + c * 179)) * 2654435761) >>> 0;
        if (isCorner || hash % 2 === 0) {
          ctx.fillRect(startX + c * cell, startY + r * cell, cell - 2, cell - 2);
        }
      }
    }
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 17px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SCAN AT HUB', W - 179, 384);
    ctx.textAlign = 'left';

    // Metadata columns
    const cols = [
      { label: 'MEMBER', value: customer?.name || 'Customer', x: 68 },
      { label: 'MEMBERSHIP ID', value: membership.id || '—', x: 330 },
      { label: 'PURCHASED', value: membership.purchaseDate || '—', x: 680 },
      { label: 'EXPIRES', value: membership.expiryDate || '—', x: 890 },
    ];
    cols.forEach((col) => {
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = '600 17px "Segoe UI", Arial, sans-serif';
      ctx.fillText(col.label, col.x, 488);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 24px "Segoe UI", Arial, sans-serif';
      ctx.fillText(col.value, col.x, 526);
    });

    // Bottom footer bar
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`CREDITS: ${remaining} / ${membership.totalCredits || 0} REMAINING`, 68, 616);
    ctx.textAlign = 'right';
    ctx.fillText('CCCP Complete Car Care • Forge India Connect Pvt. Ltd.', W - 68, 616);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${membership.id || 'CCCP-Membership-Card'}.png`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Digital Membership Card image downloaded.');
    }, 'image/png');
  };

  return (
    <div className="bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-100 min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-8">
        {/* 1. Automotive Image Welcome Banner */}
        <div
          className="relative rounded-2xl overflow-hidden bg-cover bg-center text-white shadow-md"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1600&q=80')",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(15,23,42,0.92) 0%, rgba(30,41,59,0.78) 55%, rgba(185,28,28,0.45) 100%)',
            }}
          />
          <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div className="max-w-2xl space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                Welcome Back, {customer?.name || 'Customer'}!
              </h1>
              <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
                Your complete car care journey starts here. Manage your vehicles, book services, and keep your car running smoothly.
              </p>
              <p className="text-xs text-neutral-300 pt-1">
                {customer?.email} • {customer?.mobile}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/vehicles?add=true"
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-semibold transition-colors border border-white/20"
              >
                Add Vehicle
              </Link>
              <Link
                to="/book"
                className="px-5 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#B80716] text-white text-xs font-bold transition-colors shadow-sm"
              >
                Book a Service
              </Link>
            </div>
          </div>
        </div>

        {toast && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between text-sm font-medium">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
              {toast}
            </span>
            <button onClick={() => setToast('')}>
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* 2. Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Vehicles', value: vehicles.length, icon: CarFront, to: '/vehicles' },
            { label: 'Total Bookings', value: bookings.length, icon: ClipboardList, to: '/bookings' },
            { label: 'Upcoming Services', value: upcomingBookings.length, icon: Clock, to: '/bookings?tab=Upcoming' },
            { label: 'Completed Services', value: completedBookings.length, icon: ShieldCheck, to: '/bookings?tab=Completed' },
          ].map((s, idx) => {
            const Icon = s.icon;
            return (
              <Link
                key={s.label}
                to={s.to}
                style={{ animationDelay: `${idx * 75}ms`, animationFillMode: 'both' }}
                className="animate-page-enter group bg-white rounded-2xl border border-[#EBEBEB] p-5 cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-md hover:border-[#E5091B]/50 active:scale-[0.98] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-medium text-[#666666]">{s.label}</p>
                  <p className="text-2xl font-extrabold text-[#171717] mt-1">{s.value}</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-red-50 text-[#E5091B] flex items-center justify-center shrink-0 transition-all duration-200 group-hover:bg-[#E5091B] group-hover:text-white group-hover:scale-105">
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Emergency Assistance History (banner hidden on Dashboard) */}
        <EmergencyAssistanceSection hideBanner />

        {/* 12. Car Wash Membership Section */}
        <section className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-[#171717] flex items-center gap-2">
                <Droplets className="w-5 h-5 text-[#E5091B]" strokeWidth={1.75} />
                Car Wash Membership
              </h2>
              <p className="text-xs text-[#666666] mt-0.5">
                Save on regular exterior & interior car washes across all participating CCCP hubs.
              </p>
            </div>
            {membership ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Status: {membership.status}
              </span>
            ) : (membershipPlans || []).length > 3 ? (
              <button
                type="button"
                onClick={() => setShowAllPlans((prev) => !prev)}
                className="text-red-600 border border-red-200 hover:bg-red-50 px-4 py-2 rounded-lg text-sm font-medium transition self-start sm:self-auto"
              >
                {showAllPlans ? 'Show Less' : 'View All'}
              </button>
            ) : null}
          </div>

          {membership ? (
            <div className="grid lg:grid-cols-3 gap-6 items-stretch">
              {/* Digital Membership Card */}
              <div className="lg:col-span-2 relative overflow-hidden bg-gradient-to-r from-[#071A38] via-[#0B3A7D] to-[#0878F9] text-white rounded-2xl p-6 flex flex-col justify-between space-y-5 shadow-lg">
                {/* Gold left accent curve */}
                <div className="absolute -left-6 -top-10 w-24 h-44 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 rotate-12 opacity-90" />
                <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-sky-300/20 to-transparent pointer-events-none" />

                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="pl-2">
                    <span className="inline-block px-3 py-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-400 text-[#0B2545] text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                      CCCP Digital Wash Pass
                    </span>
                    <h3 className="text-2xl font-extrabold mt-2.5 tracking-tight">{membership.planName} Plan</h3>
                    <p className="font-mono text-sm font-bold text-amber-300 mt-1 tracking-wide">{membership.id}</p>
                    <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-md bg-white/15 text-sky-100 text-xs font-medium">
                      {membership.summary}
                    </span>
                  </div>
                  <div className="bg-white text-[#0B2545] p-2.5 rounded-xl flex flex-col items-center shadow-md">
                    <QrCode className="w-12 h-12" strokeWidth={1.5} />
                    <span className="text-[9px] font-extrabold mt-1">SCAN AT HUB</span>
                  </div>
                </div>

                <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-t border-white/15 pt-4">
                  <div className="sm:border-r sm:border-white/15 pr-2">
                    <p className="text-sky-200/80 text-[11px]">Member</p>
                    <p className="font-bold truncate">{customer?.name}</p>
                  </div>
                  <div className="sm:border-r sm:border-white/15 pr-2">
                    <p className="text-sky-200/80 text-[11px]">Membership ID</p>
                    <p className="font-mono font-bold">{membership.id}</p>
                  </div>
                  <div className="sm:border-r sm:border-white/15 pr-2">
                    <p className="text-sky-200/80 text-[11px]">Purchased</p>
                    <p className="font-bold">{membership.purchaseDate}</p>
                  </div>
                  <div>
                    <p className="text-sky-200/80 text-[11px]">Expires</p>
                    <p className="font-bold">{membership.expiryDate}</p>
                  </div>
                </div>
              </div>

              {/* Credits & Actions */}
              <div className="bg-[#FAFAFA] border border-[#EBEBEB] rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                    <p className="text-lg font-extrabold text-[#171717]">{membership.totalCredits}</p>
                    <p className="text-[11px] text-[#666666]">Total</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                    <p className="text-lg font-extrabold text-[#666666]">{membership.usedCredits}</p>
                    <p className="text-[11px] text-[#666666]">Used</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                    <p className="text-lg font-extrabold text-[#E5091B]">
                      {membership.totalCredits - membership.usedCredits}
                    </p>
                    <p className="text-[11px] text-[#666666]">Left</p>
                  </div>
                </div>

                <div className="space-y-2">
                  {(membership.totalCredits - membership.usedCredits) <= 0 ? (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        disabled
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-200 text-slate-500 text-xs font-bold cursor-not-allowed"
                      >
                        Book Car Wash
                      </button>
                      <p className="text-[11px] text-center text-[#E5091B] font-semibold">
                        You have used all your membership washes.
                      </p>
                    </div>
                  ) : (
                    <Link
                      to="/book?service=Car%20Wash"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#B80716]"
                    >
                      Book Car Wash
                    </Link>
                  )}
                  <button
                    onClick={handleDownloadCard}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                  >
                    <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Download Membership Card
                  </button>
                  <button
                    onClick={() => {
                      const plan = (membershipPlans || []).find((p) => String(p._id || p.id) === String(membership.planId)) || (membershipPlans || [])[0];
                      if (plan) {
                        setPreviewPlan(plan);
                      }
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Renew Membership
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAllPlans((prev) => !prev)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#E5091B] hover:bg-red-50"
                  >
                    {showAllPlans ? 'Hide Other Plans' : 'View Other Plans'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {(!membership || showAllPlans) && ((membershipPlans || []).length === 0 ? (
            <div className="py-8 text-center text-xs text-[#666666] border border-dashed border-[#EBEBEB] rounded-xl">
              No active Car Wash Membership plans available right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(showAllPlans ? (membershipPlans || []) : (membershipPlans || []).slice(0, 3)).map((plan) => (
                <div
                  key={plan._id || plan.id}
                  className="border border-[#EBEBEB] rounded-2xl p-5 flex flex-col justify-between hover:border-[#E5091B] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-extrabold text-[#171717]">{plan.name}</h3>
                      <span className="text-xs font-semibold bg-[#F5F5F5] px-2.5 py-1 rounded-full text-[#555555]">
                        {plan.durationLabel || `${plan.durationMonths || 1} Month(s)`}
                      </span>
                    </div>
                    <p className="text-2xl font-extrabold text-[#E5091B] mt-2">
                      ₹{Number(plan.price || 0).toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-[#666666] mt-2">
                      {plan.summary ||
                        `${plan.serviceCredits?.exteriorWash ?? plan.exteriorWashes ?? plan.exterior_washes ?? 0} Exterior Washes & ${plan.serviceCredits?.interiorCleaning ?? plan.interiorCleanings ?? plan.interior_cleanings ?? 0} Interior Cleanings`}
                    </p>
                    {plan.description ? (
                      <p className="text-[11px] text-[#888888] mt-1">{plan.description}</p>
                    ) : null}
                  </div>
                  <button
                    onClick={() => {
                      setPreviewPlan(plan);
                    }}
                    className="mt-5 w-full py-2.5 rounded-xl bg-[#171717] hover:bg-[#E5091B] text-white text-xs font-bold transition-colors"
                  >
                    Select {plan.name} Plan
                  </button>
                </div>
              ))}
            </div>
          ))}
        </section>

        {/* 3. My Vehicles & 4/5. Upcoming Bookings + Live Tracking */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-[#171717]">Upcoming & Live Bookings</h2>
              <Link to="/bookings" className="text-xs font-bold text-[#E5091B] hover:underline">
                View All
              </Link>
            </div>
            {[...inProgressBookings, ...upcomingBookings].slice(0, 3).map((b) => (
              <div key={b.id} className="p-4 rounded-xl border border-[#EBEBEB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#171717]">{b.id}</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-[#E5091B]">
                      {b.status}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-[#171717] mt-1">{b.vehicleName || b.vehicleLabel}</p>
                  <p className="text-xs text-[#666666]">
                    {b.serviceName || b.services?.join(', ')} • {b.date} • {b.centerName || 'CCCP Hub'}
                  </p>
                </div>
                <Link
                  to={`/track?booking=${b.id}`}
                  className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold text-center"
                >
                  Track Live
                </Link>
              </div>
            ))}
            {inProgressBookings.length === 0 && upcomingBookings.length === 0 && (
              <p className="text-xs text-[#666666]">No upcoming or active bookings right now.</p>
            )}
          </div>

          {/* Notifications */}
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-3">
            <h2 className="font-extrabold text-[#171717] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
              Notifications
            </h2>
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-[#F5F5F5] text-xs">
                <p className="font-bold text-[#171717]">{n.title}</p>
                <p className="text-[#666666] mt-0.5">{n.message}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 6. Extra Services */}
        <section className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
          <h2 className="font-extrabold text-[#171717]">Extra Services</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {EXTRA_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <Link
                  key={svc.title}
                  to={`/book?service=${encodeURIComponent(svc.title)}`}
                  className="p-3.5 rounded-xl border border-[#EBEBEB] hover:border-[#E5091B] hover:bg-red-50/40 transition-all text-center flex flex-col items-center"
                >
                  <Icon className="w-5 h-5 text-[#E5091B] mb-2" strokeWidth={1.75} />
                  <p className="text-xs font-bold text-[#171717]">{svc.title}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 7/8/9. Offers & Insurance Overview */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 flex items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-[#E5091B]">
                <Tag className="w-3.5 h-3.5" strokeWidth={1.75} />
                Offers & Discounts
              </span>
              <h3 className="text-lg font-extrabold text-[#171717] mt-1">Flat 15% Off Periodic Service</h3>
              <p className="text-xs text-[#666666] mt-0.5">Use code CCCP15 at checkout.</p>
            </div>
            <Link to="/book" className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold shrink-0">
              Claim
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 flex items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-blue-600">
                <Shield className="w-3.5 h-3.5" strokeWidth={1.75} />
                Insurance Overview
              </span>
              <h3 className="text-lg font-extrabold text-[#171717] mt-1">Zero-Dep & Cashless Claims</h3>
              <p className="text-xs text-[#666666] mt-0.5">Manage policies & renewals in one place.</p>
            </div>
            <Link to="/insurance" className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-bold text-[#171717] shrink-0">
              View <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </div>

      {/* Plan Details Preview Modal */}
      {previewPlan &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setPreviewPlan(null)}>
            <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-extrabold text-[#171717]">{previewPlan.name}</h3>
                  <p className="text-xs text-[#666666] mt-0.5">
                    Validity: {previewPlan.durationLabel || `${previewPlan.duration || previewPlan.durationMonths || previewPlan.validity || previewPlan.validityMonths || 1} ${previewPlan.durationUnit || 'Month(s)'}`}
                  </p>
                </div>
                <p className="text-2xl font-extrabold text-[#E5091B]">
                  ₹{Number(previewPlan.price || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="space-y-2 text-xs text-slate-700">
                <p className="font-bold uppercase tracking-wider text-slate-400 text-[11px]">Included Benefits</p>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>{previewPlan.serviceCredits?.exteriorWash ?? previewPlan.exteriorWashes ?? previewPlan.exterior_washes ?? 0} Exterior Washes</li>
                  <li>{previewPlan.serviceCredits?.interiorCleaning ?? previewPlan.interiorCleanings ?? previewPlan.interior_cleanings ?? 0} Interior Cleanings</li>
                  {Array.isArray(previewPlan.benefits) && previewPlan.benefits.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
                {previewPlan.description && (
                  <div className="pt-2">
                    <p className="font-bold uppercase tracking-wider text-slate-400 text-[11px] mb-1">Description</p>
                    <p className="text-slate-600 leading-relaxed">{previewPlan.description}</p>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPreviewPlan(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const chosen = previewPlan;
                    setPreviewPlan(null);
                    setSelectedPlan(chosen);
                    setShowPaymentModal(true);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-bold transition"
                >
                  Proceed to Payment
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Membership Payment Gateway Modal */}
      {showPaymentModal &&
        selectedPlan &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
              {/* Gateway Header */}
              <div className="bg-gradient-to-r from-[#0B2545] to-[#163B6B] px-6 py-4 flex items-center justify-between text-white">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">FIC Secure Pay</p>
                  <h3 className="text-base font-extrabold">
                    {selectedPlan.name} Membership
                  </h3>
                </div>
                <button
                  onClick={() => { if (!gatewayProcessing) setShowPaymentModal(false); }}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                >
                  <X className="w-4 h-4 text-white" strokeWidth={2} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {/* Summary */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div className="text-xs space-y-0.5">
                    <p className="font-bold text-slate-900">{selectedPlan.summary}</p>
                    <p className="text-slate-500">
                      Validity: {selectedPlan.durationLabel || `${selectedPlan.duration || selectedPlan.durationMonths || selectedPlan.validity || selectedPlan.validityMonths || 1} ${selectedPlan.durationUnit || 'Month(s)'}`}
                    </p>
                  </div>
                  <p className="text-xl font-extrabold text-[#0B2545]">
                    ₹{selectedPlan.price.toLocaleString('en-IN')}
                  </p>
                </div>

                {/* Payment Method Picker */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700">Choose Payment Method</p>
                  <div className="grid grid-cols-2 gap-2">
                    {['UPI', 'Card', 'Net Banking', 'Wallet'].map((method) => (
                      <button
                        key={method}
                        type="button"
                        disabled={gatewayProcessing}
                        onClick={() => setGatewayMethod(method)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition ${
                          gatewayMethod === method
                            ? 'border-[#0B2545] bg-[#EDF6FF] text-[#0B2545]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action Button */}
                <button
                  disabled={gatewayProcessing}
                  onClick={() => {
                    setGatewayProcessing(true);
                    setTimeout(() => {
                      handleActivateMembership(selectedPlan);
                      setGatewayProcessing(false);
                    }, 900);
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0B2545] to-[#0878F9] hover:opacity-95 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition"
                >
                  <CreditCard className="w-4 h-4" strokeWidth={1.75} />
                  {gatewayProcessing
                    ? 'Processing Payment...'
                    : `Pay ₹${selectedPlan.price.toLocaleString('en-IN')} via ${gatewayMethod}`}
                </button>
                <p className="text-[11px] text-center text-slate-400">
                  Secured by FIC Payment Gateway • Instant activation
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
