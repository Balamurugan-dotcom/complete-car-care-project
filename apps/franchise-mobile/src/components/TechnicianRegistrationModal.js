import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { apiRequest } from '../services/api';

const SPECIALIZATIONS = [
  'General Car Mechanic',
  'Engine Specialist',
  'Electrical Technician',
  'AC Technician',
  'Denting and Painting',
  'Tyre and Wheel Specialist',
  'Battery Specialist',
  'Vehicle Diagnostics',
  'Washing and Detailing',
  'Multi-Specialist Technician',
];

const STEPS = [
  { num: 1, label: '1. Personal' },
  { num: 2, label: '2. Professional' },
  { num: 3, label: '3. Skills & Docs' },
  { num: 4, label: '4. Emergency & Login' },
  { num: 5, label: '5. Review' },
];

export default function TechnicianRegistrationModal({ visible, onClose, onSuccess, franchiseCode = 'CCCP' }) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    fullName: '',
    dob: '',
    gender: 'Male',
    mobile: '',
    altMobile: '',
    email: '',
    address: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    jobRole: 'Senior Technician',
    specializations: ['General Car Mechanic'],
    experience: '',
    prevWorkplace: '',
    employmentType: 'Full-Time',
    workShift: 'Morning',
    salary: '',
    skills: '',
    idType: 'Aadhaar',
    idNumber: '',
    emergencyName: '',
    emergencyPhone: '',
    emergencyRelation: 'Family',
    password: '',
    payoutUpiId: '',
  });

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const toggleSpecialization = (spec) => {
    setForm((prev) => {
      const exists = prev.specializations.includes(spec);
      const next = exists
        ? prev.specializations.filter((s) => s !== spec)
        : [...prev.specializations, spec];
      return { ...prev, specializations: next.length ? next : [spec] };
    });
  };

  const handleDetectLocation = async () => {
    Alert.alert('Location', 'Please enter address details manually.');
  };

  const validateStep = (targetStep) => {
    const nextErrors = {};
    if (targetStep === 1) {
      if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required';
      if (!form.dob.trim()) nextErrors.dob = 'Date of birth is required';
      if (!/^\d{10}$/.test(form.mobile.replace(/\D/g, ''))) nextErrors.mobile = 'Valid 10-digit mobile is required';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = 'Valid email is required';
      if (!form.address.trim()) nextErrors.address = 'Current address is required';
      if (!form.city.trim()) nextErrors.city = 'City is required';
      if (!form.district.trim()) nextErrors.district = 'District is required';
      if (!form.state.trim()) nextErrors.state = 'State is required';
      if (!/^\d{6}$/.test(form.pincode.replace(/\D/g, ''))) nextErrors.pincode = 'Valid 6-digit PIN is required';
    } else if (targetStep === 2) {
      if (!form.jobRole.trim()) nextErrors.jobRole = 'Job role is required';
      if (!form.experience.trim()) nextErrors.experience = 'Experience (years) is required';
    } else if (targetStep === 4) {
      if (!form.emergencyName.trim()) nextErrors.emergencyName = 'Emergency contact name is required';
      if (!/^\d{10}$/.test(form.emergencyPhone.replace(/\D/g, ''))) {
        nextErrors.emergencyPhone = 'Valid 10-digit emergency phone is required';
      }
      if (form.password.length < 6) nextErrors.password = 'Password must be at least 6 characters';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(5, s + 1));
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const payload = {
        name: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.mobile.replace(/\D/g, '').slice(-10),
        password: form.password || 'Password@123',
        role: 'technician',
        specialization: form.specializations[0] || 'General Car Mechanic',
        experienceYears: Number.parseInt(form.experience, 10) || 0,
        skills: form.specializations,
        payoutUpiId: form.payoutUpiId.trim(),
      };
      await apiRequest('/api/v1/admin/staff', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      Alert.alert('Success', 'Technician registered successfully!');
      if (onSuccess) await onSuccess();
      if (onClose) onClose();
    } catch (err) {
      Alert.alert('Registration Failed', err?.response?.data?.message || err?.message || 'Could not register technician.');
    } finally {
      setSaving(false);
    }
  };

  const renderField = (label, key, placeholder, options = {}) => (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, errors[key] ? styles.inputError : null]}
        value={form[key]}
        onChangeText={(v) => updateField(key, v)}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        {...options}
      />
      {errors[key] ? <Text style={styles.errorText}>{errors[key]}</Text> : null}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.headerIcon}>
                <Text style={{ fontSize: 18, color: '#EA580C', fontWeight: '700' }}>+</Text>
              </View>
              <View>
                <Text style={styles.headerTitle}>Register New Technician</Text>
                <Text style={styles.headerSub}>Step {step} of 5 • Franchise: {franchiseCode}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={{ fontSize: 20, color: '#64748B', fontWeight: '600' }}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Horizontal Step Indicator */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stepBar} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
            {STEPS.map((s) => {
              const active = step === s.num;
              const done = step > s.num;
              return (
                <TouchableOpacity
                  key={s.num}
                  onPress={() => { if (s.num < step) setStep(s.num); }}
                  style={[
                    styles.stepPill,
                    active && styles.stepPillActive,
                    done && styles.stepPillDone,
                  ]}
                >
                  <Text style={[styles.stepPillText, (active || done) && styles.stepPillTextActive]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Form Body */}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {step === 1 && (
              <View>
                {renderField('Full Name *', 'fullName', "Enter technician's full name")}
                {renderField('Date of Birth *', 'dob', 'dd-mm-yyyy')}

                <View style={styles.fieldWrap}>
                  <Text style={styles.label}>Gender</Text>
                  <View style={styles.chipRow}>
                    {['Male', 'Female', 'Other'].map((g) => (
                      <TouchableOpacity
                        key={g}
                        onPress={() => updateField('gender', g)}
                        style={[styles.chip, form.gender === g && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, form.gender === g && styles.chipTextActive]}>{g}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {renderField('Mobile Number *', 'mobile', '10-digit mobile', { keyboardType: 'phone-pad', maxLength: 10 })}
                {renderField('Alternative Mobile', 'altMobile', '10-digit mobile (optional)', { keyboardType: 'phone-pad', maxLength: 10 })}
                {renderField('Email Address *', 'email', 'technician@example.com', { keyboardType: 'email-address', autoCapitalize: 'none' })}

                <View style={styles.fieldWrap}>
                  <View style={styles.between}>
                    <Text style={styles.label}>Current Address *</Text>
                    <TouchableOpacity onPress={handleDetectLocation} disabled={detectingLocation} style={styles.detectBtn}>
                      {detectingLocation ? (
                        <ActivityIndicator size="small" color="#EA580C" />
                      ) : (
                        <Text style={styles.detectBtnText}>📍 Detect Live Location</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }, errors.address ? styles.inputError : null]}
                    value={form.address}
                    onChangeText={(v) => updateField('address', v)}
                    placeholder="Street, area, landmark..."
                    placeholderTextColor="#94A3B8"
                    multiline
                  />
                  {errors.address ? <Text style={styles.errorText}>{errors.address}</Text> : null}
                </View>

                {renderField('City *', 'city', 'Enter city (e.g., Bengaluru)')}
                {renderField('District *', 'district', 'Enter district')}
                {renderField('State *', 'state', 'Enter state (e.g., Karnataka)')}
                {renderField('PIN Code *', 'pincode', '6-digit PIN', { keyboardType: 'number-pad', maxLength: 6 })}
              </View>
            )}

            {step === 2 && (
              <View>
                {renderField('Job Role *', 'jobRole', 'Senior Technician')}
                {renderField('Experience (Years) *', 'experience', 'e.g., 3', { keyboardType: 'number-pad' })}
                {renderField('Previous Workplace', 'prevWorkplace', 'Workshop / Garage name (optional)')}

                <View style={styles.fieldWrap}>
                  <Text style={styles.label}>Employment Type</Text>
                  <View style={styles.chipRow}>
                    {['Full-Time', 'Part-Time', 'Contract'].map((t) => (
                      <TouchableOpacity
                        key={t}
                        onPress={() => updateField('employmentType', t)}
                        style={[styles.chip, form.employmentType === t && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, form.employmentType === t && styles.chipTextActive]}>{t}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.fieldWrap}>
                  <Text style={styles.label}>Work Shift</Text>
                  <View style={styles.chipRow}>
                    {['Morning', 'Evening', 'Rotational'].map((s) => (
                      <TouchableOpacity
                        key={s}
                        onPress={() => updateField('workShift', s)}
                        style={[styles.chip, form.workShift === s && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, form.workShift === s && styles.chipTextActive]}>{s}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {renderField('Monthly Salary (₹)', 'salary', 'e.g., 22000', { keyboardType: 'number-pad' })}
              </View>
            )}

            {step === 3 && (
              <View>
                <Text style={styles.label}>Specializations (Select one or more)</Text>
                <View style={[styles.chipRow, { flexWrap: 'wrap', marginBottom: 16 }]}>
                  {SPECIALIZATIONS.map((spec) => {
                    const active = form.specializations.includes(spec);
                    return (
                      <TouchableOpacity
                        key={spec}
                        onPress={() => toggleSpecialization(spec)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{spec}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {renderField('Additional Skills', 'skills', 'e.g., OBD-II Scanning, Hybrid Systems')}
                <View style={styles.fieldWrap}>
                  <Text style={styles.label}>ID Proof Type</Text>
                  <View style={styles.chipRow}>
                    {['Aadhaar', 'PAN', 'Driving License'].map((id) => (
                      <TouchableOpacity
                        key={id}
                        onPress={() => updateField('idType', id)}
                        style={[styles.chip, form.idType === id && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, form.idType === id && styles.chipTextActive]}>{id}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                {renderField('ID Number', 'idNumber', 'Enter ID number (optional)')}
              </View>
            )}

            {step === 4 && (
              <View>
                {renderField('Emergency Contact Name *', 'emergencyName', 'Contact person name')}
                {renderField('Emergency Contact Phone *', 'emergencyPhone', '10-digit mobile', { keyboardType: 'phone-pad', maxLength: 10 })}
                {renderField('Relationship', 'emergencyRelation', 'e.g., Father, Spouse, Friend')}
                {renderField('Payout UPI ID (Optional)', 'payoutUpiId', 'e.g., tech@upi', { autoCapitalize: 'none' })}

                <View style={styles.fieldWrap}>
                  <Text style={styles.label}>Technician Portal Password *</Text>
                  <View style={[styles.passRow, errors.password ? styles.inputError : null]}>
                    <TextInput
                      style={{ flex: 1, color: '#0F172A', fontSize: 14, paddingVertical: 10 }}
                      value={form.password}
                      onChangeText={(v) => updateField('password', v)}
                      placeholder="Minimum 6 characters"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showPass}
                    />
                    <TouchableOpacity onPress={() => setShowPass((s) => !s)}>
                      <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>{showPass ? 'Hide' : 'Show'}</Text>
                    </TouchableOpacity>
                  </View>
                  {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
                </View>
              </View>
            )}

            {step === 5 && (
              <View style={styles.reviewCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <Text style={{ fontSize: 18, color: '#16A34A', fontWeight: '700' }}>✓</Text>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A' }}>Review Technician Details</Text>
                </View>
                <Text style={styles.reviewItem}>Name: <Text style={styles.reviewVal}>{form.fullName}</Text></Text>
                <Text style={styles.reviewItem}>Mobile: <Text style={styles.reviewVal}>{form.mobile}</Text></Text>
                <Text style={styles.reviewItem}>Email: <Text style={styles.reviewVal}>{form.email}</Text></Text>
                <Text style={styles.reviewItem}>Location: <Text style={styles.reviewVal}>{form.city}, {form.state} - {form.pincode}</Text></Text>
                <Text style={styles.reviewItem}>Role: <Text style={styles.reviewVal}>{form.jobRole} ({form.experience} yrs)</Text></Text>
                <Text style={styles.reviewItem}>Specializations: <Text style={styles.reviewVal}>{form.specializations.join(', ')}</Text></Text>
                <Text style={styles.reviewItem}>Emergency: <Text style={styles.reviewVal}>{form.emergencyName} ({form.emergencyPhone})</Text></Text>
              </View>
            )}
          </ScrollView>

          {/* Sticky Bottom Navigation */}
          <View style={styles.footer}>
            <TouchableOpacity
              onPress={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1 || saving}
              style={[styles.prevBtn, step === 1 && { opacity: 0.45 }]}
            >
              <Text style={styles.prevBtnText}>← Previous</Text>
            </TouchableOpacity>

            {step < 5 ? (
              <TouchableOpacity onPress={handleNext} style={styles.nextBtn}>
                <Text style={styles.nextBtnText}>Next →</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={handleSubmit} disabled={saving} style={[styles.nextBtn, saving && { opacity: 0.7 }]}>
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.nextBtnText}>Register Technician</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  headerSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  closeBtn: { padding: 6 },
  stepBar: { maxHeight: 52, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingVertical: 8 },
  stepPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stepPillActive: { backgroundColor: '#EA580C', borderColor: '#EA580C' },
  stepPillDone: { backgroundColor: '#FFF7ED', borderColor: '#FDBA74' },
  stepPillText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  stepPillTextActive: { color: '#FFFFFF' },
  body: { padding: 16, paddingBottom: 32 },
  fieldWrap: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: '#1E293B', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  inputError: { borderColor: '#DC2626' },
  errorText: { color: '#DC2626', fontSize: 12, marginTop: 4 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FDBA74',
  },
  detectBtnText: { fontSize: 11, fontWeight: '600', color: '#EA580C' },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  chipActive: { backgroundColor: '#FFF7ED', borderColor: '#EA580C' },
  chipText: { fontSize: 13, fontWeight: '500', color: '#475569' },
  chipTextActive: { color: '#EA580C', fontWeight: '700' },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  reviewCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  reviewItem: { fontSize: 13, color: '#64748B' },
  reviewVal: { fontWeight: '600', color: '#0F172A' },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  prevBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  prevBtnText: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  nextBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#EA580C',
  },
  nextBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});
