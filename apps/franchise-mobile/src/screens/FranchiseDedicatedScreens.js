import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  Switch,
} from 'react-native';
import {
  ChevronLeft,
  AlertTriangle,
  Car,
  Users,
  Package,
  BarChart2,
  Bell,
  Settings,
  Search,
  CheckCircle2,
  Phone,
  MapPin,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';

function ScreenHeader({ title, onBack }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={{ width: 34 }} />
    </View>
  );
}

export function FranchiseEmergencyScreen({ emergencies = [], onAssignEmergency, onBack }) {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Emergency Bookings" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {emergencies.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.subText}>No emergency SOS bookings routed to your center right now.</Text>
          </View>
        ) : (
          emergencies.map((e) => {
            const targetId = e.backendId || e.id;
            const isAssigned = Boolean(e.assignedTechName || e.assignedTechId);
            const isTerminal = ['resolved', 'completed', 'cancelled'].includes((e.status || '').toLowerCase());
            return (
              <View key={targetId} style={[styles.card, { borderLeftWidth: 4, borderLeftColor: '#DC2626' }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                    <AlertTriangle size={16} color="#DC2626" strokeWidth={2} />
                    <Text style={styles.cardTitle}>#{e.id} • {e.issueType}</Text>
                  </View>
                  <Text style={styles.amount}>{(e.status || 'pending').replace(/_/g, ' ')}</Text>
                </View>
                <Text style={styles.subText}>{e.customer} • {e.vehicle}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <MapPin size={14} color={COLORS.textSecondary} />
                  <Text style={styles.subText}>{e.locationText || e.pincode || 'Location pending'}</Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#EA580C' }}>
                    Tech: {e.assignedTechName || 'Unassigned'}
                  </Text>
                  {!isAssigned && !isTerminal && onAssignEmergency ? (
                    <TouchableOpacity
                      style={{ backgroundColor: '#EA580C', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 }}
                      onPress={() => onAssignEmergency(targetId, e.id)}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>Assign Tech</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

export function FranchiseVehiclesScreen({ bookings = [], onBack }) {
  const [search, setSearch] = useState('');
  const filtered = bookings.filter(
    (b) =>
      !search.trim() ||
      (b.vehicle || '').toLowerCase().includes(search.toLowerCase()) ||
      (b.customer || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="Vehicles" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.searchRow}>
          <Search size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search vehicle or owner..."
            placeholderTextColor={COLORS.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        {filtered.map((b) => (
          <View key={b.id} style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
                <Car size={18} color="#EA580C" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{b.vehicle}</Text>
                <Text style={styles.subText}>Owner: {b.customer} • Last Service: {b.service}</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function FranchiseCustomersScreen({ bookings = [], onBack }) {
  const [search, setSearch] = useState('');
  const filtered = bookings.filter(
    (b) => !search.trim() || (b.customer || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="Customers" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.searchRow}>
          <Search size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search customer name..."
            placeholderTextColor={COLORS.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        {filtered.map((b) => (
          <View key={b.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={[styles.iconBox, { backgroundColor: '#EFF6FF' }]}>
                  <Users size={18} color="#2563EB" strokeWidth={2} />
                </View>
                <View>
                  <Text style={styles.cardTitle}>{b.customer}</Text>
                  <Text style={styles.subText}>{b.vehicle}</Text>
                </View>
              </View>
              <Phone size={18} color="#EA580C" />
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function FranchiseInventoryScreen({ inventory = [], onBack }) {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Inventory" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {inventory.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.subText}>No inventory records found for your center.</Text>
          </View>
        ) : (
          inventory.map((raw) => {
            const stock = Number(raw.stock ?? raw.quantity ?? 0);
            const minStock = Number(raw.minStock ?? raw.reorderLevel ?? 5);
            const low = stock <= minStock;
            return (
              <View key={raw._id || raw.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <View style={[styles.iconBox, { backgroundColor: low ? '#FEF2F2' : '#ECFDF5' }]}>
                      <Package size={18} color={low ? '#DC2626' : '#059669'} strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{raw.productName || raw.name}</Text>
                      <Text style={styles.subText}>Stock: {stock} {raw.unit || 'Units'}</Text>
                    </View>
                  </View>
                  <View style={[styles.badge, { backgroundColor: low ? '#FEF2F2' : '#ECFDF5' }]}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: low ? '#DC2626' : '#059669' }}>
                      {low ? 'Low Stock' : 'In Stock'}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

export function FranchiseReportsScreen({ bookings = [], reports = null, onBack }) {
  const totalBookings = Number(reports?.kpis?.totalBookings ?? bookings.length);
  const completed = Number(
    reports?.kpis?.completedJobs ??
      bookings.filter((b) => b.status === 'Completed' || ['completed', 'delivered', 'qc_approved'].includes(b.rawStatus)).length
  );
  const completionRate =
    reports?.completionRate !== undefined
      ? `${reports.completionRate}%`
      : totalBookings > 0
      ? `${Math.round((completed / totalBookings) * 100)}%`
      : '0%';
  const cancellationRate = reports?.cancellationRate !== undefined ? `${reports.cancellationRate}%` : '0%';
  const avgTicket = Number(reports?.avgTicketSize || 0).toLocaleString('en-IN');
  const procurementSpend = Number(reports?.totalProcurementSpend || 0).toLocaleString('en-IN');

  return (
    <View style={styles.container}>
      <ScreenHeader title="Reports & Analytics" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
              <BarChart2 size={20} color="#EA580C" strokeWidth={2} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Monthly Performance</Text>
              <Text style={styles.subText}>Total Bookings: {totalBookings} • Completed: {completed}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.subText}>Completion Rate</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#059669' }}>{completionRate}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.subText}>Cancellation Rate</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#DC2626' }}>{cancellationRate}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.subText}>Avg. Ticket Size</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#EA580C' }}>₹{avgTicket}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.subText}>Procurement Spend</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: COLORS.textPrimary }}>₹{procurementSpend}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export function FranchiseNotificationsScreen({
  notifications = [],
  franchiseId = '',
  onSubmitDelayReply,
  onMarkAllRead,
  onMarkRead,
  onBack,
}) {
  const [bookingCode, setBookingCode] = useState('');
  const [eta, setEta] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyErr, setReplyErr] = useState('');
  const [replyMsg, setReplyMsg] = useState('');

  const handleSendReply = async () => {
    setReplyErr('');
    setReplyMsg('');
    if (!reason.trim()) {
      setReplyErr('Please enter the reason for the delay.');
      return;
    }
    if (!eta.trim()) {
      setReplyErr('Please enter the estimated completion time.');
      return;
    }
    if (!franchiseId) {
      setReplyErr('Unable to identify your franchise ID.');
      return;
    }
    if (!onSubmitDelayReply) {
      setReplyErr('Delay response handler is unavailable.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitDelayReply({
        reason: reason.trim(),
        eta: eta.trim(),
        bookingCode: bookingCode.trim(),
      });
      setReplyMsg('Response sent to Service Supervisor & Main Admin.');
      setReason('');
      setEta('');
      setBookingCode('');
    } catch (err) {
      setReplyErr(err?.message || 'Failed to send delay response.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Alerts & Notifications" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Service Delay Warning Response Panel */}
        <View style={[styles.card, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#78350F' }}>
            Respond to Service Delay Warning
          </Text>
          <Text style={{ fontSize: 12, color: '#92400E', lineHeight: 17 }}>
            If your garage received a delay warning from the Service Supervisor, submit the reason and updated completion time here.
          </Text>

          {replyErr ? (
            <View style={{ backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#B91C1C' }}>{replyErr}</Text>
            </View>
          ) : null}
          {replyMsg ? (
            <View style={{ backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#047857' }}>{replyMsg}</Text>
            </View>
          ) : null}

          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>Booking ID (optional)</Text>
            <TextInput
              style={{
                backgroundColor: COLORS.white,
                borderWidth: 1,
                borderColor: '#CBD5E1',
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 9,
                fontSize: 13,
                color: COLORS.textPrimary,
              }}
              placeholder="e.g., BK-1024"
              placeholderTextColor="#94A3B8"
              value={bookingCode}
              onChangeText={setBookingCode}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>Estimated Completion Time *</Text>
            <TextInput
              style={{
                backgroundColor: COLORS.white,
                borderWidth: 1,
                borderColor: '#CBD5E1',
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 9,
                fontSize: 13,
                color: COLORS.textPrimary,
              }}
              placeholder="e.g., Today 5:30 PM"
              placeholderTextColor="#94A3B8"
              value={eta}
              onChangeText={setEta}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>Reason for Delay *</Text>
            <TextInput
              style={{
                backgroundColor: COLORS.white,
                borderWidth: 1,
                borderColor: '#CBD5E1',
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 9,
                fontSize: 13,
                color: COLORS.textPrimary,
                minHeight: 68,
                textAlignVertical: 'top',
              }}
              placeholder="Explain the reason for delay (e.g., waiting for spare part delivery)..."
              placeholderTextColor="#94A3B8"
              value={reason}
              onChangeText={setReason}
              multiline
            />
          </View>

          <TouchableOpacity
            onPress={handleSendReply}
            disabled={submitting}
            activeOpacity={0.85}
            style={{
              backgroundColor: submitting ? '#F59E0B' : '#D97706',
              borderRadius: 10,
              paddingVertical: 11,
              alignItems: 'center',
              marginTop: 2,
              opacity: submitting ? 0.7 : 1,
            }}
          >
            <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '800' }}>
              {submitting ? 'Sending Response...' : 'Send Delay Response'}
            </Text>
          </TouchableOpacity>
        </View>

        {notifications.some((n) => !n.read) && (
          <TouchableOpacity onPress={onMarkAllRead} style={{ alignSelf: 'flex-end', marginBottom: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#EA580C' }}>Mark All as Read</Text>
          </TouchableOpacity>
        )}
        {notifications.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.subText}>You are all caught up — no notifications yet.</Text>
          </View>
        ) : (
          notifications.map((n) => (
            <TouchableOpacity
              key={n.id}
              onPress={() => onMarkRead && onMarkRead(n.id)}
              style={[styles.card, !n.read && { borderColor: '#FDBA74', backgroundColor: '#FFF7ED' }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
                  <Bell size={18} color="#EA580C" strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{n.title}</Text>
                  <Text style={styles.subText}>{n.desc}</Text>
                  <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{n.time}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

export function FranchiseSettingsScreen({ onBack }) {
  const [autoAssign, setAutoAssign] = useState(true);
  const [alerts, setAlerts] = useState(true);
  return (
    <View style={styles.container}>
      <ScreenHeader title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Auto-Assign Technicians</Text>
            <Switch value={autoAssign} onValueChange={setAutoAssign} trackColor={{ false: '#CBD5E1', true: '#FDBA74' }} thumbColor={autoAssign ? '#EA580C' : '#F8FAFC'} />
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Emergency Booking Alerts</Text>
            <Switch value={alerts} onValueChange={setAlerts} trackColor={{ false: '#CBD5E1', true: '#FDBA74' }} thumbColor={alerts ? '#EA580C' : '#F8FAFC'} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    height: 56,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 12, paddingBottom: 100 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  subText: { fontSize: 12, color: COLORS.textSecondary },
  amount: { fontSize: 14, fontWeight: '800', color: '#EA580C' },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 4 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 13, color: COLORS.textPrimary },
});
