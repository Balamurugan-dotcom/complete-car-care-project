import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Switch,
  Alert,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { Search, X, Image as ImageIcon, FileText } from 'lucide-react-native';

import {
  fetchFranchiseServicesApi,
  fetchMasterServicesApi,
  createFranchiseServiceApi,
  updateFranchiseServiceApi,
  toggleFranchiseServiceAvailabilityApi,
  deleteFranchiseServiceApi,
} from '../services/api';
import { franchiseRealtime } from '../services/realtime';

export default function ServiceManagementScreen({ token, onBack }) {
  const [services, setServices] = useState([]);
  const [masterCatalog, setMasterCatalog] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [masterPickerOpen, setMasterPickerOpen] = useState(false);
  const [selectedDocs, setSelectedDocs] = useState([]);

  const CATEGORIES = [
    'Periodic Maintenance',
    'Ceramic & PPF Protection',
    'Car Wash & Detailing',
    'AC & Electrical',
    'Batteries',
    'Wheel Alignment & Tyres',
    'Denting & Painting',
    'Engine & Transmission',
    'General Service',
  ];
  const VEHICLE_TYPES = ['Four Wheeler', 'Two Wheeler', 'SUV / Luxury', 'All Vehicles'];

  const [form, setForm] = useState({
    masterServiceId: '',
    serviceName: '',
    category: 'Periodic Maintenance',
    description: '',
    price: '',
    vehicleType: 'Four Wheeler',
    estimatedDuration: '90 mins',
    imageUrl: '',
    availability: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [frData, mData] = await Promise.all([
        fetchFranchiseServicesApi(),
        fetchMasterServicesApi().catch(() => []),
      ]);
      setServices(frData?.services || []);
      setStats(frData?.stats || { total: 0, active: 0, pending: 0, inactive: 0 });
      setMasterCatalog(Array.isArray(mData) ? mData : []);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to load services from server.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
    const unsub = franchiseRealtime.subscribe('service:updated', loadData);
    return () => unsub();
  }, [loadData]);

  const openAdd = () => {
    setEditing(null);
    setSelectedDocs([]);
    setForm({
      masterServiceId: '',
      serviceName: '',
      category: 'Periodic Maintenance',
      description: '',
      price: '',
      vehicleType: 'Four Wheeler',
      estimatedDuration: '90 mins',
      imageUrl: '',
      availability: true,
    });
    setModalVisible(true);
  };

  const openEdit = (srv) => {
    setEditing(srv);
    setSelectedDocs([]);
    setForm({
      masterServiceId: srv.masterServiceId || '',
      serviceName: srv.serviceName,
      category: srv.category,
      description: srv.description || '',
      price: String(srv.price),
      vehicleType: srv.vehicleType || 'Four Wheeler',
      estimatedDuration: srv.estimatedDuration || '90 mins',
      imageUrl: srv.imageUrl || srv.image || '',
      availability: Boolean(srv.availability),
    });
    setModalVisible(true);
  };

  const handleSelectMaster = (m) => {
    setMasterPickerOpen(false);
    if (!m) {
      setForm((p) => ({ ...p, masterServiceId: '' }));
      return;
    }
    setForm((p) => ({
      ...p,
      masterServiceId: m._id || m.id || '',
      serviceName: m.serviceName || m.name || p.serviceName,
      category: m.category || p.category,
      price: m.price != null ? String(m.price) : p.price,
      estimatedDuration: m.estimatedDuration || m.duration || p.estimatedDuration,
      vehicleType: m.vehicleType || p.vehicleType,
      imageUrl: m.imageUrl || m.image || p.imageUrl,
      description: m.description || p.description,
    }));
  };

  const handlePickImage = async () => {
    Alert.alert('Image URL', 'Please enter the Service Image URL in the field above.');
  };

  const handlePickDocs = async () => {
    Alert.alert('Supporting Documents', 'Document upload is available on the Franchise Web Portal.');
  };

  const handleSave = async (isDraft = false) => {
    if (!form.serviceName.trim() || !form.price) {
      Alert.alert('Validation', 'Service name and price are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        isDraft,
        resubmit: !isDraft && editing && (editing.approvalStatus === 'Rejected' || editing.approvalStatus === 'Draft'),
      };
      if (editing) {
        await updateFranchiseServiceApi(editing._id, payload);
      } else {
        await createFranchiseServiceApi(payload);
      }
      setModalVisible(false);
      await loadData();
      if (!isDraft) {
        Alert.alert('Submitted', 'Service submitted for Admin approval');
      }
    } catch (err) {
      Alert.alert('Error', err?.message || 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (srv) => {
    Alert.alert('Delete Service', `Remove "${srv.serviceName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteFranchiseServiceApi(srv._id);
            await loadData();
          } catch (err) {
            Alert.alert('Error', err?.message || 'Failed to delete service.');
          }
        },
      },
    ]);
  };

  const toggleAvailability = async (srv) => {
    try {
      await toggleFranchiseServiceAvailabilityApi(srv._id, !srv.availability);
      await loadData();
    } catch (err) {
      Alert.alert('Error', err?.message || 'Failed to update availability.');
    }
  };

  const filtered = services.filter((s) => {
    const matchesSearch = !search || s.serviceName.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'All' || s.approvalStatus === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} disabled={!onBack}>
          <Text style={styles.title}>{onBack ? '‹ ' : ''}Service Management</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Text style={styles.addBtnText}>+ Add Service</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}><Text style={styles.statLabel}>Total</Text><Text style={styles.statVal}>{stats.total}</Text></View>
        <View style={styles.statCard}><Text style={styles.statLabel}>Active</Text><Text style={[styles.statVal, { color: '#059669' }]}>{stats.active}</Text></View>
        <View style={styles.statCard}><Text style={styles.statLabel}>Pending</Text><Text style={[styles.statVal, { color: '#D97706' }]}>{stats.pending}</Text></View>
        <View style={styles.statCard}><Text style={styles.statLabel}>Inactive</Text><Text style={[styles.statVal, { color: '#64748B' }]}>{stats.inactive}</Text></View>
      </View>

      <View style={styles.searchWrap}>
        <Search size={18} color="#94A3B8" strokeWidth={1.75} />
        <TextInput
          style={styles.searchInputField}
          value={search}
          onChangeText={setSearch}
          placeholder="Search services..."
          placeholderTextColor="#94A3B8"
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        {['All', 'Approved', 'Pending', 'Rejected', 'Draft'].map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f)}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          ListEmptyComponent={<Text style={styles.emptyText}>No services found. Tap + Add Service to get started.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.catText}>{item.category}</Text>
                  <Text style={styles.nameText}>{item.serviceName}</Text>
                </View>
                <View style={styles.badge}><Text style={styles.badgeText}>{item.approvalStatus}</Text></View>
              </View>
              <Text style={styles.metaText}>₹{item.price} • {item.estimatedDuration} • {item.vehicleType}</Text>
              {item.approvalStatus === 'Rejected' && item.rejectionReason ? (
                <Text style={styles.rejectText}>Reason: {item.rejectionReason}</Text>
              ) : null}
              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => toggleAvailability(item)} style={styles.actionBtn}>
                  <Text style={styles.actionText}>{item.availability ? 'Available' : 'Unavailable'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
                  <Text style={[styles.actionText, { color: '#DC2626' }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editing ? 'Edit Service' : 'Add Service'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 6 }}>
                <X size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Select from Master Catalog</Text>
              <TouchableOpacity
                onPress={() => setMasterPickerOpen((v) => !v)}
                style={styles.pickerBtn}
              >
                <Text style={{ color: form.masterServiceId ? '#0F172A' : '#64748B', fontSize: 14 }}>
                  {form.masterServiceId
                    ? masterCatalog.find((m) => (m._id || m.id) === form.masterServiceId)?.serviceName || 'Master Service Selected'
                    : '-- Choose Master Service or Enter Custom --'}
                </Text>
              </TouchableOpacity>
              {masterPickerOpen ? (
                <View style={styles.dropdownList}>
                  <TouchableOpacity onPress={() => handleSelectMaster(null)} style={styles.dropdownItem}>
                    <Text style={{ color: '#64748B', fontSize: 13 }}>-- Choose Master Service or Enter Custom --</Text>
                  </TouchableOpacity>
                  {masterCatalog.map((m) => (
                    <TouchableOpacity key={m._id || m.id} onPress={() => handleSelectMaster(m)} style={styles.dropdownItem}>
                      <Text style={{ color: '#0F172A', fontSize: 13, fontWeight: '600' }}>{m.serviceName || m.name}</Text>
                      <Text style={{ color: '#64748B', fontSize: 11 }}>{m.category} • ₹{m.price}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}

              <Text style={styles.fieldLabel}>Service Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Full Synthetic Oil Change"
                placeholderTextColor="#94A3B8"
                value={form.serviceName}
                onChangeText={(v) => setForm((p) => ({ ...p, serviceName: v }))}
              />

              <Text style={styles.fieldLabel}>Category *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {CATEGORIES.map((cat) => {
                    const active = form.category === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setForm((p) => ({ ...p, category: cat }))}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              <Text style={styles.fieldLabel}>Price (₹) *</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={form.price}
                onChangeText={(v) => setForm((p) => ({ ...p, price: v }))}
              />

              <Text style={styles.fieldLabel}>Estimated Duration</Text>
              <TextInput
                style={styles.input}
                placeholder="90 mins"
                placeholderTextColor="#94A3B8"
                value={form.estimatedDuration}
                onChangeText={(v) => setForm((p) => ({ ...p, estimatedDuration: v }))}
              />

              <Text style={styles.fieldLabel}>Vehicle Type</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {VEHICLE_TYPES.map((vt) => {
                  const active = form.vehicleType === vt;
                  return (
                    <TouchableOpacity
                      key={vt}
                      onPress={() => setForm((p) => ({ ...p, vehicleType: vt }))}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{vt}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Service Image URL</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                value={form.imageUrl}
                onChangeText={(v) => setForm((p) => ({ ...p, imageUrl: v }))}
              />

              <Text style={styles.fieldLabel}>Upload Service Image</Text>
              <TouchableOpacity onPress={handlePickImage} style={styles.uploadBox}>
                {form.imageUrl ? (
                  <View style={{ alignItems: 'center', gap: 8 }}>
                    <Image source={{ uri: form.imageUrl }} style={{ width: 96, height: 64, borderRadius: 8 }} resizeMode="cover" />
                    <Text style={{ fontSize: 12, color: '#2563EB', fontWeight: '600' }}>Tap to change image</Text>
                  </View>
                ) : (
                  <View style={{ alignItems: 'center', gap: 6 }}>
                    <ImageIcon size={24} color="#2563EB" />
                    <Text style={{ fontSize: 13, color: '#2563EB', fontWeight: '600' }}>Upload Image (Gallery / Camera)</Text>
                    <Text style={{ fontSize: 11, color: '#94A3B8' }}>JPG, JPEG, PNG, WEBP (max 10 MB)</Text>
                  </View>
                )}
              </TouchableOpacity>

              <Text style={styles.fieldLabel}>Description</Text>
              <TextInput
                style={[styles.input, { minHeight: 84, textAlignVertical: 'top' }]}
                placeholder="Describe service inclusions and details..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={4}
                value={form.description}
                onChangeText={(v) => setForm((p) => ({ ...p, description: v }))}
              />

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 6 }}>
                <Text style={[styles.fieldLabel, { marginBottom: 0 }]}>Upload Supporting Documents</Text>
                <TouchableOpacity onPress={handlePickDocs} style={styles.selectFilesBtn}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#2563EB' }}>Select Files</Text>
                </TouchableOpacity>
              </View>
              <Text style={{ fontSize: 11, color: '#64748B', marginBottom: 8 }}>
                Service Brochure, Price List, Service Details, Product Info (PDF, JPG, JPEG, PNG, XLS, XLSX • max 10 MB each)
              </Text>
              {selectedDocs.map((doc, idx) => (
                <View key={`${doc.name}-${idx}`} style={styles.docRow}>
                  <FileText size={14} color="#475569" />
                  <Text style={{ flex: 1, fontSize: 12, color: '#0F172A' }} numberOfLines={1}>{doc.name}</Text>
                  <TouchableOpacity onPress={() => setSelectedDocs((prev) => prev.filter((_, i) => i !== idx))}>
                    <X size={16} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              ))}

              <View style={styles.switchRow}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#0F172A' }}>Available for booking</Text>
                <Switch value={form.availability} onValueChange={(v) => setForm((p) => ({ ...p, availability: v }))} />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity onPress={() => handleSave(true)} disabled={saving} style={styles.draftBtn}>
                <Text style={{ color: '#334155', fontWeight: '600', fontSize: 14 }}>Save Draft</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={saving} onPress={() => handleSave(false)} style={styles.submitBtn}>
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>{saving ? 'Submitting...' : 'Submit for Approval'}</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A' },
  addBtn: { backgroundColor: '#2563EB', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: '#FFF', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  statLabel: { fontSize: 11, color: '#64748B' },
  statVal: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 12, marginBottom: 10, gap: 8 },
  searchInputField: { flex: 1, paddingVertical: 10, fontSize: 14, color: '#0F172A' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#1E293B', marginBottom: 6 },
  pickerBtn: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 12, marginBottom: 12, backgroundColor: '#F8FAFC' },
  dropdownList: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, marginBottom: 12, backgroundColor: '#FFF', maxHeight: 180 },
  dropdownItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  chipActive: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#2563EB' },
  uploadBox: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#CBD5E1', borderRadius: 12, padding: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 12, backgroundColor: '#F8FAFC' },
  selectFilesBtn: { borderWidth: 1, borderColor: '#BFDBFE', backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 6 },
  modalFooter: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#FFF' },
  filterRow: { maxHeight: 40, marginBottom: 10 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: '#E2E8F0', marginRight: 8 },
  filterChipActive: { backgroundColor: '#2563EB' },
  filterText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  filterTextActive: { color: '#FFFFFF' },
  card: { backgroundColor: '#FFF', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  catText: { fontSize: 11, color: '#2563EB', fontWeight: '600' },
  nameText: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  badge: { backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '600', color: '#334155' },
  metaText: { fontSize: 12, color: '#475569', marginTop: 6 },
  rejectText: { fontSize: 12, color: '#DC2626', marginTop: 4 },
  cardActions: { flexDirection: 'row', gap: 10, marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  actionBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  actionText: { fontSize: 12, fontWeight: '600', color: '#0F172A' },
  emptyText: { textAlign: 'center', color: '#64748B', marginTop: 40, fontSize: 14 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 16, maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10, marginBottom: 10, fontSize: 14 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 8 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1' },
  draftBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFF' },
  submitBtn: { flex: 1.4, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 10, backgroundColor: '#2563EB' },
});
