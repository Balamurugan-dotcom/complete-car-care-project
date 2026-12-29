import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal, Animated, RefreshControl, ActivityIndicator, Image, SafeAreaView } from 'react-native';
import { Building2, Bell, ShieldCheck, HelpCircle, Headphones, LogOut, ChevronRight, ChevronLeft, X, Eye, EyeOff, FileText, Copy } from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { fetchProfileApi } from '../services/api';

function DetailRow({ label, value }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', gap: 12 }}>
      <Text style={{ fontSize: 13, color: '#64748B', flex: 0.9 }}>{label}</Text>
      <Text style={{ fontSize: 13, fontWeight: '600', color: '#0F172A', flex: 1.1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
}

export default function FranchiseProfileScreen({ user, onLogout }) {
  const [popup, setPopup] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [profileData, setProfileData] = useState(user || {});
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [refreshingProfile, setRefreshingProfile] = useState(false);
  const [showAccNum, setShowAccNum] = useState(false);
  const [previewUri, setPreviewUri] = useState(null);
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const fetchLatestProfile = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshingProfile(true);
    else setLoadingProfile(true);
    try {
      const fetched = await fetchProfileApi();
      const userObj = fetched?.user || fetched?.profile || fetched || {};
      if (userObj && typeof userObj === 'object') {
        setProfileData((prev) => ({ ...prev, ...userObj }));
      }
    } catch {
      // Fall back to cached user prop
    } finally {
      setLoadingProfile(false);
      setRefreshingProfile(false);
    }
  }, []);

  useEffect(() => {
    fetchLatestProfile(false);
  }, [fetchLatestProfile]);

  useEffect(() => {
    if (detailsOpen) {
      fetchLatestProfile(false);
    }
  }, [detailsOpen, fetchLatestProfile]);

  const handleCopyReferral = (code) => {
    if (!code) return;
    setPopup({
      title: 'Referral Code',
      message: `Your referral code is "${code}".`,
      icon: ShieldCheck,
      showCancel: false,
    });
  };

  useEffect(() => {
    if (popup) {
      scaleAnim.setValue(0.92);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.timing(opacityAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 7, useNativeDriver: true }),
      ]).start();
    }
  }, [popup, scaleAnim, opacityAnim]);

  const menu = [
    {
      label: 'Center Notifications',
      icon: Bell,
      action: () =>
        setPopup({
          title: 'Center Notifications',
          message: `Push notifications and booking alerts are currently active for ${user?.shopName || 'your service center'}.`,
          icon: Bell,
          showCancel: false,
        }),
    },
    {
      label: 'Service Center License',
      icon: ShieldCheck,
      action: () =>
        setPopup({
          title: 'Service Center License',
          message: `License ID: ${user?.franchiseCode || user?.franchiseId || 'Pending'}\nStatus: ${user?.kycStatus === 'verified' ? 'Active & Verified' : (user?.kycStatus || 'Pending')}\nCity: ${user?.city || '—'}`,
          icon: ShieldCheck,
          showCancel: false,
        }),
    },
    {
      label: 'Franchise Support',
      icon: HelpCircle,
      action: () =>
        setPopup({
          title: 'Franchise Support',
          message: 'Need assistance? Contact CCCP Franchise Helpdesk:\nPhone: +91 80 4567 8900\nEmail: support@cccpfranchise.in',
          icon: Headphones,
          showCancel: true,
        }),
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Franchise Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setDetailsOpen(true)}
          style={styles.profileCard}
        >
          <View style={styles.avatar}>
            <Building2 size={28} color={COLORS.primary} strokeWidth={1.9} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{profileData?.shopName || profileData?.franchiseName || user?.shopName || 'CCCP Service Center'}</Text>
            <Text style={styles.sub}>
              Owner: {profileData?.name || user?.name || '—'}
              {(profileData?.franchiseCode || profileData?.partnerCode || profileData?.userCode || user?.franchiseCode || user?.userCode)
                ? `  •  ID: ${profileData?.franchiseCode || profileData?.partnerCode || profileData?.userCode || user?.franchiseCode || user?.userCode}`
                : ''}
            </Text>
            <Text style={styles.sub}>
              {(profileData?.phone || profileData?.mobile || user?.phone || user?.mobile)
                ? `+91 ${profileData?.phone || profileData?.mobile || user?.phone || user?.mobile}`
                : (profileData?.email || user?.email || '')}
            </Text>
          </View>
          <ChevronRight size={20} color={COLORS.textSecondary} strokeWidth={1.75} />
        </TouchableOpacity>

        <View style={styles.menuCard}>
          {menu.map((m, idx) => {
            const Icon = m.icon;
            return (
              <TouchableOpacity
                key={m.label}
                style={[styles.menuRow, idx < menu.length - 1 && styles.divider]}
                onPress={m.action}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon size={18} color={COLORS.primary} strokeWidth={1.85} />
                  <Text style={styles.menuText}>{m.label}</Text>
                </View>
                <ChevronRight size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <LogOut size={18} color={COLORS.emergency} strokeWidth={1.85} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 10.5, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6 }}>
          © Copyright reserved to Forge India Connect Pvt. Ltd.
        </Text>
      </ScrollView>

      {/* Franchise Profile Details Modal */}
      <Modal visible={detailsOpen} animationType="slide" onRequestClose={() => setDetailsOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', gap: 10 }}>
            <TouchableOpacity onPress={() => setDetailsOpen(false)} style={{ padding: 4 }}>
              <ChevronLeft size={24} color="#0F172A" />
            </TouchableOpacity>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#0F172A', flex: 1 }}>My Profile</Text>
            <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669' }}>
                {profileData?.kycStatus === 'verified' ? 'Verified • Active' : (profileData?.kycStatus || 'Active')}
              </Text>
            </View>
          </View>

          {loadingProfile ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator size="large" color="#EA580C" />
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
              refreshControl={<RefreshControl refreshing={refreshingProfile} onRefresh={() => fetchLatestProfile(true)} tintColor="#EA580C" />}
            >
              {/* Header Profile Banner */}
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: '#EA580C', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF' }}>
                    {String(profileData?.name || 'V').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A' }}>{profileData?.name || '—'}</Text>
                  <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                    Franchise Owner • {profileData?.franchiseCode || profileData?.partnerCode || profileData?.userCode || '—'} • {profileData?.city || '—'} • Active
                  </Text>
                  <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                    {profileData?.email || '—'} • {profileData?.phone || profileData?.mobile || '—'}
                  </Text>
                </View>
              </View>

              {/* 1. Personal Information */}
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#EA580C', marginBottom: 8 }}>1. Personal Information</Text>
                <DetailRow label="Full Name" value={profileData?.name || '—'} />
                <DetailRow label="Email Address" value={profileData?.email || '—'} />
                <DetailRow label="Mobile Number" value={profileData?.phone || profileData?.mobile || '—'} />
                <DetailRow label="Alternate Contact" value={profileData?.altPhone || profileData?.alternatePhone || 'Not provided'} />
                <DetailRow label="Date of Birth" value={profileData?.dob || 'Not provided'} />
                <DetailRow label="Gender" value={profileData?.gender || 'Not provided'} />
                <DetailRow label="Street Address" value={profileData?.address || profileData?.streetAddress || '—'} />
                <DetailRow label="City & State" value={[profileData?.city, profileData?.state].filter(Boolean).join(', ') || '—'} />
                <DetailRow label="PIN Code" value={profileData?.pincode || '—'} />
              </View>

              {/* 2. Role & Assignment */}
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#EA580C', marginBottom: 8 }}>2. Role & Assignment</Text>
                <DetailRow label="Portal Role" value="Franchise Owner" />
                <DetailRow label="Employee / Partner Code" value={profileData?.franchiseCode || profileData?.partnerCode || profileData?.userCode || '—'} />
                <DetailRow label="Designation" value={profileData?.designation || 'Franchise Managing Partner'} />
                <DetailRow label="Assigned Zone / Hub" value={profileData?.zone || profileData?.city || '—'} />
                <DetailRow label="Work Shift" value={profileData?.workShift || 'General (9 AM - 6 PM)'} />
                <DetailRow label="Member Since" value={profileData?.createdAt ? new Date(profileData.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '26 Dec 2026'} />
              </View>

              {/* 3. Linked Franchise Hub & Referral Code */}
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#EA580C', marginBottom: 8 }}>3. Linked Franchise Hub & Referral</Text>
                <DetailRow label="Linked Franchise Hub" value={`${profileData?.shopName || profileData?.franchiseName || '—'} (${profileData?.franchiseCode || profileData?.partnerCode || '—'})`} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 }}>
                  <Text style={{ fontSize: 13, color: '#64748B' }}>Personal Referral Code</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', backgroundColor: '#F8FAFC', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      {profileData?.referralCode || 'FIC-FRN-6631'}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleCopyReferral(profileData?.referralCode || 'FIC-FRN-6631')}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFF7ED', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: '#FDBA74' }}
                    >
                      <Copy size={13} color="#EA580C" />
                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#EA580C' }}>Copy</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#EA580C', marginBottom: 8 }}>2. Workshop / Service Center Details</Text>
                <DetailRow label="Workshop Name" value={profileData?.shopName || profileData?.franchiseName || '—'} />
                <DetailRow label="Franchise Code" value={profileData?.franchiseCode || profileData?.userCode || profileData?.franchiseId || '—'} />
                <DetailRow label="Street Address" value={profileData?.address || profileData?.streetAddress || '—'} />
                <DetailRow label="City / District" value={[profileData?.city, profileData?.district].filter(Boolean).join(', ') || '—'} />
                <DetailRow label="State & PIN" value={[profileData?.state, profileData?.pincode].filter(Boolean).join(' - ') || '—'} />
                <DetailRow label="Operating Hours" value={profileData?.operatingHours || '08:30 AM - 08:00 PM'} />
                <DetailRow label="Working Days" value={profileData?.workingDays || 'Mon - Sun'} />
                <DetailRow label="Service Bays" value={profileData?.serviceBays ? `${profileData.serviceBays} Bays` : '—'} />
                <DetailRow label="Supported Vehicles" value={Array.isArray(profileData?.vehicleTypes) ? profileData.vehicleTypes.join(', ') : (profileData?.vehicleTypes || 'Four Wheeler, Two Wheeler')} />
              </View>

              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#EA580C', marginBottom: 8 }}>3. KYC & Bank Account Details</Text>
                <DetailRow label="GST Number" value={profileData?.gstNumber || '—'} />
                <DetailRow label="PAN Number" value={profileData?.panNumber || '—'} />
                <DetailRow label="Trade / Shop License" value={profileData?.tradeLicenseNumber || profileData?.licenseNumber || '—'} />
                <DetailRow label="Account Holder" value={profileData?.bankAccountHolder || profileData?.name || '—'} />
                <DetailRow label="Bank Name" value={profileData?.bankName || '—'} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
                  <Text style={{ fontSize: 13, color: '#64748B' }}>Account Number</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#0F172A' }}>
                      {profileData?.bankAccountNumber
                        ? showAccNum
                          ? profileData.bankAccountNumber
                          : `•••• •••• ${String(profileData.bankAccountNumber).slice(-4)}`
                        : '—'}
                    </Text>
                    {profileData?.bankAccountNumber ? (
                      <TouchableOpacity onPress={() => setShowAccNum((s) => !s)}>
                        {showAccNum ? <EyeOff size={15} color="#64748B" /> : <Eye size={15} color="#64748B" />}
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
                <DetailRow label="IFSC Code" value={profileData?.ifscCode || '—'} />
              </View>

              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#EA580C', marginBottom: 8 }}>4. Registration Documents & Photos</Text>
                {[
                  { label: 'Workshop Photo', uri: profileData?.workshopPhoto || profileData?.shopPhoto },
                  { label: 'Owner ID Proof', uri: profileData?.ownerIdProof || profileData?.idProof },
                  { label: 'Shop / Trade License', uri: profileData?.tradeLicenseDoc || profileData?.licenseDoc },
                  { label: 'Cancelled Cheque / Passbook', uri: profileData?.cancelledCheque },
                  { label: 'Signed MOU / SLA', uri: profileData?.mouDocument },
                ].map((doc) => (
                  <TouchableOpacity
                    key={doc.label}
                    disabled={!doc.uri}
                    onPress={() => doc.uri && setPreviewUri(doc.uri)}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <FileText size={16} color={doc.uri ? '#EA580C' : '#94A3B8'} />
                      <Text style={{ fontSize: 13, color: '#0F172A', fontWeight: '500' }}>{doc.label}</Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: doc.uri ? '#EA580C' : '#94A3B8' }}>
                      {doc.uri ? 'View' : 'Not Uploaded'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      <Modal visible={Boolean(previewUri)} transparent animationType="fade" onRequestClose={() => setPreviewUri(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <TouchableOpacity onPress={() => setPreviewUri(null)} style={{ position: 'absolute', top: 44, right: 20, padding: 8 }}>
            <X size={28} color="#FFFFFF" />
          </TouchableOpacity>
          {previewUri ? <Image source={{ uri: previewUri }} style={{ width: '100%', height: '75%' }} resizeMode="contain" /> : null}
        </View>
      </Modal>

      <Modal visible={Boolean(popup)} transparent animationType="none" onRequestClose={() => setPopup(null)}>
        <View style={styles.popupOverlay}>
          <Animated.View style={[styles.popupCard, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
            <TouchableOpacity style={styles.popupCloseBtn} onPress={() => setPopup(null)} activeOpacity={0.7}>
              <X size={18} color={COLORS.textSecondary} strokeWidth={2} />
            </TouchableOpacity>

            {popup ? (
              <>
                <View style={styles.popupIconWrap}>
                  <popup.icon size={26} color="#DC2626" strokeWidth={1.75} />
                </View>
                <Text style={styles.popupTitle}>{popup.title}</Text>
                <Text style={styles.popupMessage}>{popup.message}</Text>

                <View style={styles.popupActions}>
                  {popup.showCancel ? (
                    <TouchableOpacity style={styles.popupCancelBtn} onPress={() => setPopup(null)} activeOpacity={0.8}>
                      <Text style={styles.popupCancelText}>Close</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    style={[styles.popupOkBtn, !popup.showCancel && { flex: 1 }]}
                    onPress={() => setPopup(null)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.popupOkText}>OK</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : null}
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.white, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 14, paddingBottom: 100 },
  profileCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 54, height: 54, borderRadius: 18, backgroundColor: '#FFF7ED', borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  sub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  menuCard: { backgroundColor: COLORS.white, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  divider: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  menuText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  logoutBtn: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logoutText: { fontSize: 14, fontWeight: '800', color: COLORS.emergency },
  popupOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  popupCard: { width: '100%', maxWidth: 360, backgroundColor: COLORS.white, borderRadius: 22, padding: 22, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, elevation: 8, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  popupCloseBtn: { position: 'absolute', top: 14, right: 14, padding: 4 },
  popupIconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  popupTitle: { fontSize: 18, fontWeight: '800', color: '#DC2626', textAlign: 'center' },
  popupMessage: { fontSize: 14, color: COLORS.textPrimary, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  popupActions: { flexDirection: 'row', gap: 10, marginTop: 20, width: '100%' },
  popupCancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  popupCancelText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  popupOkBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#DC2626', alignItems: 'center' },
  popupOkText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
});
