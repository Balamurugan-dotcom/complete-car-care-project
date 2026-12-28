import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { ChevronLeft, Crown, CheckCircle2, Droplets } from 'lucide-react-native';
import { fetchMembershipPlans, fetchMyMemberships, purchaseMembershipApi } from '../services/api';
import { realtimeClient } from '../services/realtime';
import AppRefreshControl from '../components/AppRefreshControl';

export default function MembershipPlansScreen({
  myMemberships = [],
  onBack,
  onNavigate,
  onPurchased,
}) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasingId, setPurchasingId] = useState('');

  const [liveMemberships, setLiveMemberships] = useState([]);
  const [showOtherPlans, setShowOtherPlans] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const [list, mine] = await Promise.all([
        fetchMembershipPlans(),
        fetchMyMemberships().catch(() => []),
      ]);
      setPlans(Array.isArray(list) ? list : []);
      if (Array.isArray(mine)) setLiveMemberships(mine);
    } catch {
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
    const unsub1 = realtimeClient?.on?.('membership_plans_updated', () => loadPlans());
    const unsub2 = realtimeClient?.on?.('membership:updated', () => loadPlans());
    const unsub3 = realtimeClient?.on?.('membership.purchased', () => loadPlans());
    return () => {
      if (typeof unsub1 === 'function') unsub1();
      if (typeof unsub2 === 'function') unsub2();
      if (typeof unsub3 === 'function') unsub3();
    };
  }, [loadPlans]);

  const effectiveMemberships = liveMemberships.length > 0 ? liveMemberships : myMemberships;
  const activeSub = (effectiveMemberships || []).find(
    (m) => String(m.status || '').toLowerCase() === 'active'
  ) || (effectiveMemberships || [])[0];

  const [previewPlan, setPreviewPlan] = useState(null);
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentSuccess, setPaymentSuccess] = useState(null);

  const handleSelectPlan = (plan) => {
    setPaymentSuccess(null);
    setPreviewPlan(plan);
  };

  const handleConfirmDemoPayment = async (simulateFail = false) => {
    if (!checkoutPlan || purchasingId) return;
    const planId = checkoutPlan._id || checkoutPlan.id;
    setPurchasingId(planId);
    try {
      const res = await purchaseMembershipApi({
        planId,
        paymentMode: 'demo',
        paymentMethod,
        demoOutcome: simulateFail ? 'failed' : 'success',
      });
      const created = res?.data || res;
      setPaymentSuccess({
        membershipId: created?.membershipId || 'CCCP-MEM-2026-000001',
        transactionId: created?.paymentTransactionId || `TXN-DEMO-${Date.now()}`,
        planName: checkoutPlan.name,
        amount: Math.round(Number(checkoutPlan.price || 0) * 1.18),
        expiryDate: created?.expiryDate,
      });
      if (onPurchased) await onPurchased();
    } catch (err) {
      Alert.alert('Payment Failed', err?.message || 'Unable to process demo payment. Please retry.');
    } finally {
      setPurchasingId('');
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color="#1E293B" strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Membership Plans</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<AppRefreshControl refreshing={loading} onRefresh={loadPlans} />}
      >
        <Text style={styles.subtitle}>
          Save on regular exterior &amp; interior car washes across all participating CCCP hubs.
        </Text>

        {activeSub && (() => {
          const remExt = activeSub.remainingCredits?.exteriorWash ?? activeSub.remainingExterior ?? activeSub.exteriorWashes ?? 0;
          const remInt = activeSub.remainingCredits?.interiorCleaning ?? activeSub.remainingInterior ?? activeSub.interiorCleanings ?? 0;
          const usedExt = activeSub.usedCredits?.exteriorWash ?? activeSub.usedExterior ?? 0;
          const usedInt = activeSub.usedCredits?.interiorCleaning ?? activeSub.usedInterior ?? 0;
          const totalExt = activeSub.totalCredits?.exteriorWash ?? (remExt + usedExt);
          const totalInt = activeSub.totalCredits?.interiorCleaning ?? (remInt + usedInt);
          const totalWashes = totalExt + totalInt;
          const usedWashes = usedExt + usedInt;
          const remainingWashes = remExt + remInt;
          const expDate = activeSub.expiryDate || activeSub.expiresAt;
          const purDate = activeSub.purchaseDate || activeSub.createdAt;
          return (
            <View style={[styles.activeBanner, { gap: 10 }]}>
              <View style={[styles.activeBannerTop, { justifyContent: 'space-between' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                  <Crown size={18} color="#FF6B00" />
                  <Text style={styles.activeBannerTitle}>
                    {activeSub.planSnapshot?.name || activeSub.planName || activeSub.planId?.name || 'Membership'} Plan
                  </Text>
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: remainingWashes > 0 ? '#059669' : '#DC2626' }}>
                  {remainingWashes > 0 ? 'Status: Active' : 'Exhausted'}
                </Text>
              </View>
              {activeSub.membershipId ? (
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#FF6B00' }}>
                  ID: {activeSub.membershipId}
                </Text>
              ) : null}
              <Text style={styles.activeBannerMeta}>
                Total: {totalWashes} • Used: {usedWashes} • Left: {remainingWashes} ({remExt} Ext / {remInt} Int)
              </Text>
              <Text style={styles.activeBannerExp}>
                {purDate ? `Purchased: ${new Date(purDate).toLocaleDateString('en-IN')} • ` : ''}
                {expDate ? `Expires: ${new Date(expDate).toLocaleDateString('en-IN')}` : ''}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                {remainingWashes > 0 ? (
                  <TouchableOpacity
                    style={[styles.selectBtn, { flex: 1, marginTop: 0 }]}
                    onPress={() => onNavigate?.('Bookings')}
                  >
                    <Text style={styles.selectBtnText}>Book Car Wash</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.selectBtn, { flex: 1, marginTop: 0 }]}
                    onPress={() => setShowOtherPlans(true)}
                  >
                    <Text style={styles.selectBtnText}>Renew Membership</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.selectBtn, { flex: 1, marginTop: 0, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#FF6B00' }]}
                  onPress={() => setShowOtherPlans((p) => !p)}
                >
                  <Text style={[styles.selectBtnText, { color: '#FF6B00' }]}>
                    {showOtherPlans ? 'Hide Plans' : 'View Other Plans'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}

        {(!activeSub || showOtherPlans) && (loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#FF6B00" />
            <Text style={styles.loadingText}>Loading membership plans...</Text>
          </View>
        ) : plans.length === 0 ? (
          <View style={styles.emptyCard}>
            <Droplets size={36} color="#FF6B00" />
            <Text style={styles.emptyTitle}>No Active Membership Plans</Text>
            <Text style={styles.emptySub}>
              Check back soon for new Car Wash Membership plans.
            </Text>
          </View>
        ) : (
          plans.map((plan) => {
            const id = plan._id || plan.id;
            const popular = Boolean(plan.isPopular || plan.isHighlighted);
            const busy = purchasingId === id;
            return (
              <View
                key={id}
                style={[styles.planCard, popular && styles.planCardPopular]}
              >
                <View style={styles.planTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planName}>{plan.name}</Text>
                    <Text style={styles.planDuration}>
                      {plan.durationLabel || `${plan.durationMonths || 1} Month(s)`}
                    </Text>
                  </View>
                  {popular && (
                    <View style={styles.popularBadge}>
                      <Text style={styles.popularText}>Popular</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.planPrice}>
                  ₹{Number(plan.price || 0).toLocaleString('en-IN')}
                </Text>

                <View style={styles.benefitsRow}>
                  <CheckCircle2 size={15} color="#FF6B00" />
                  <Text style={styles.benefitText}>
                    {plan.serviceCredits?.exteriorWash ?? plan.exteriorWashes ?? plan.exterior_washes ?? 0} Exterior Washes &amp; {plan.serviceCredits?.interiorCleaning ?? plan.interiorCleanings ?? plan.interior_cleanings ?? 0} Interior Cleanings
                  </Text>
                </View>
                {plan.description ? (
                  <Text style={styles.planDesc}>{plan.description}</Text>
                ) : null}

                <TouchableOpacity
                  style={[styles.selectBtn, busy && { opacity: 0.6 }]}
                  disabled={busy}
                  onPress={() => handleSelectPlan(plan)}
                >
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.selectBtnText}>Select {plan.name} Plan</Text>
                  )}
                </TouchableOpacity>
              </View>
            );
          })
        ))}
      </ScrollView>

      {/* Plan Details Preview Modal */}
      <Modal visible={Boolean(previewPlan)} transparent animationType="slide" onRequestClose={() => setPreviewPlan(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            {previewPlan && (
              <View>
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A' }}>{previewPlan.name}</Text>
                <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                  Validity: {previewPlan.duration || previewPlan.durationMonths || 1} {previewPlan.durationUnit || 'Month(s)'}
                </Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: '#FF6B00', marginTop: 8 }}>
                  ₹{Number(previewPlan.price || 0).toLocaleString('en-IN')}
                </Text>
                <View style={{ backgroundColor: '#FFF7ED', borderRadius: 12, padding: 12, marginTop: 12, gap: 4 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#9A3412' }}>Included Washes & Benefits</Text>
                  <Text style={{ fontSize: 12, color: '#334155' }}>
                    • {previewPlan.serviceCredits?.exteriorWash ?? previewPlan.exteriorWashes ?? 0} Exterior Washes
                  </Text>
                  <Text style={{ fontSize: 12, color: '#334155' }}>
                    • {previewPlan.serviceCredits?.interiorCleaning ?? previewPlan.interiorCleanings ?? 0} Interior Cleanings
                  </Text>
                  {Array.isArray(previewPlan.benefits) && previewPlan.benefits.map((b, idx) => (
                    <Text key={idx} style={{ fontSize: 12, color: '#334155' }}>• {b}</Text>
                  ))}
                  {Boolean(previewPlan.description) && (
                    <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>{previewPlan.description}</Text>
                  )}
                </View>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                  <TouchableOpacity
                    style={{ flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' }}
                    onPress={() => setPreviewPlan(null)}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#475569' }}>Close</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.selectBtn, { flex: 1, marginTop: 0 }]}
                    onPress={() => {
                      const chosen = previewPlan;
                      setPreviewPlan(null);
                      setCheckoutPlan(chosen);
                    }}
                  >
                    <Text style={styles.selectBtnText}>Proceed to Payment</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(checkoutPlan)} transparent animationType="slide" onRequestClose={() => !purchasingId && setCheckoutPlan(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            {paymentSuccess ? (
              <View style={{ alignItems: 'center', paddingVertical: 12 }}>
                <CheckCircle2 size={44} color="#16A34A" />
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A', marginTop: 10 }}>Payment Successful</Text>
                <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>Demo Payment Gateway • Verified</Text>
                <View style={{ width: '100%', backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14, marginTop: 14, gap: 6 }}>
                  <Text style={{ fontSize: 12, color: '#475569' }}>Membership ID: <Text style={{ fontWeight: '700', color: '#0F172A' }}>{paymentSuccess.membershipId}</Text></Text>
                  <Text style={{ fontSize: 12, color: '#475569' }}>Transaction ID: <Text style={{ fontWeight: '700', color: '#0F172A' }}>{paymentSuccess.transactionId}</Text></Text>
                  <Text style={{ fontSize: 12, color: '#475569' }}>Plan: <Text style={{ fontWeight: '700', color: '#0F172A' }}>{paymentSuccess.planName}</Text></Text>
                  <Text style={{ fontSize: 12, color: '#475569' }}>Amount Paid: <Text style={{ fontWeight: '700', color: '#0F172A' }}>₹{paymentSuccess.amount}</Text></Text>
                  {paymentSuccess.expiryDate && (
                    <Text style={{ fontSize: 12, color: '#475569' }}>Valid Until: <Text style={{ fontWeight: '700', color: '#0F172A' }}>{new Date(paymentSuccess.expiryDate).toLocaleDateString('en-IN')}</Text></Text>
                  )}
                </View>
                <TouchableOpacity
                  style={[styles.selectBtn, { width: '100%', marginTop: 16 }]}
                  onPress={() => {
                    setCheckoutPlan(null);
                    setPaymentSuccess(null);
                    onBack && onBack();
                  }}
                >
                  <Text style={styles.selectBtnText}>View Membership Card</Text>
                </TouchableOpacity>
              </View>
            ) : checkoutPlan ? (
              <View>
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A' }}>Demo Payment Gateway</Text>
                <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Merchant: FIC Complete Car Care (CCCP)</Text>
                <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, marginTop: 12, gap: 4 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>{checkoutPlan.name}</Text>
                  <Text style={{ fontSize: 12, color: '#475569' }}>Plan Amount: ₹{checkoutPlan.price} • GST (18%): ₹{Math.round(Number(checkoutPlan.price || 0) * 0.18)}</Text>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#FF6B00', marginTop: 2 }}>
                    Total Payable: ₹{Math.round(Number(checkoutPlan.price || 0) * 1.18)}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 12, marginBottom: 8 }}>Select Demo Payment Method</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {['UPI', 'Debit Card', 'Credit Card', 'Net Banking'].map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => setPaymentMethod(m)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: paymentMethod === m ? '#FF6B00' : '#CBD5E1',
                        backgroundColor: paymentMethod === m ? '#FFF7ED' : '#FFFFFF',
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '600', color: paymentMethod === m ? '#EA580C' : '#334155' }}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                  <TouchableOpacity
                    style={{ flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' }}
                    disabled={Boolean(purchasingId)}
                    onPress={() => setCheckoutPlan(null)}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#475569' }}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.selectBtn, { flex: 1, marginTop: 0 }]}
                    disabled={Boolean(purchasingId)}
                    onPress={() => handleConfirmDemoPayment(false)}
                  >
                    <Text style={styles.selectBtnText}>{purchasingId ? 'Processing...' : 'Pay Now'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FAF7F2' },
  header: {
    height: 56,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE6',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#1E293B' },
  scroll: { padding: 16, paddingBottom: 110, gap: 14 },
  subtitle: { fontSize: 12.5, color: '#64748B', lineHeight: 18 },
  activeBanner: {
    backgroundColor: '#FFF3E8',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FDBA74',
    padding: 14,
    gap: 4,
  },
  activeBannerTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  activeBannerTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  activeBannerMeta: { fontSize: 12, fontWeight: '700', color: '#FF6B00' },
  activeBannerExp: { fontSize: 11, color: '#64748B' },
  centerBox: { paddingVertical: 40, alignItems: 'center', gap: 10 },
  loadingText: { fontSize: 12, color: '#64748B' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
  emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 16,
    gap: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  planCardPopular: { borderColor: '#FF6B00', borderWidth: 1.5 },
  planTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planName: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  planDuration: { fontSize: 12, color: '#64748B', marginTop: 2 },
  popularBadge: {
    backgroundColor: '#FFF3E8',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  popularText: { fontSize: 11, fontWeight: '800', color: '#FF6B00' },
  planPrice: { fontSize: 22, fontWeight: '900', color: '#FF6B00' },
  benefitsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  benefitText: { fontSize: 12.5, fontWeight: '600', color: '#1E293B', flex: 1 },
  planDesc: { fontSize: 12, color: '#64748B', lineHeight: 17 },
  selectBtn: {
    marginTop: 4,
    backgroundColor: '#FF6B00',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  selectBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
