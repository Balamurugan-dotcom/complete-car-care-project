import mongoose from 'mongoose';
import { Counter } from '../models/Counter.js';

export const ROLE_PREFIX_MAP = {
  admin: 'ADM',
  franchise_owner: 'FRN',
  service_sup: 'SSP',
  insurance_sup: 'ISP',
  technician: 'TEC',
  customer: 'CUS',
};

export const ROLE_LABEL_MAP = {
  admin: 'Admin',
  franchise_owner: 'Franchise Owner',
  service_sup: 'Service Supervisor',
  insurance_sup: 'Insurance Supervisor',
  technician: 'Technician',
  customer: 'Customer',
};

const inMemorySeq = new Map();

function formatCode(prefix, num, pad = 3) {
  return `${prefix}-${String(num).padStart(pad, '0')}`;
}

export async function nextSequenceNumber(key, start = 1) {
  if (mongoose.connection.readyState === 1) {
    // Ensure counter doc is initialized at least at (start - 1) if missing, then increment atomically.
    const existing = await Counter.findById(key).lean();
    if (!existing) {
      try {
        await Counter.create({ _id: key, seq: start - 1 });
      } catch {
        // Ignore duplicate key race; another writer created it first.
      }
    }
    const doc = await Counter.findByIdAndUpdate(
      key,
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    ).lean();
    const val = Number(doc?.seq || start);
    if (val < start) {
      const bumped = await Counter.findByIdAndUpdate(
        key,
        { $max: { seq: start } },
        { new: true }
      ).lean();
      return Number(bumped?.seq || start);
    }
    return val;
  }

  const next = (inMemorySeq.get(key) ?? start - 1) + 1;
  inMemorySeq.set(key, next);
  return next;
}

export async function nextCode(key, prefix, { start = 1, pad = 3 } = {}) {
  const num = await nextSequenceNumber(key, start);
  return formatCode(prefix, num, pad);
}

export function getRolePrefix(role) {
  return ROLE_PREFIX_MAP[String(role || '').toLowerCase()] || 'USR';
}

export async function nextUserCode(role) {
  const normalizedRole = ROLE_PREFIX_MAP[role] ? role : 'customer';
  const prefix = getRolePrefix(normalizedRole);
  return nextCode(`user:${normalizedRole}`, prefix, { start: 1, pad: 3 });
}

export function nextBookingCode() {
  return nextCode('entity:booking', 'BK', { start: 101, pad: 3 });
}

export function nextQueryCode() {
  return nextCode('entity:query', 'QRY', { start: 101, pad: 3 });
}

export function nextEmergencyCode() {
  return nextCode('entity:emergency', 'SOS', { start: 101, pad: 3 });
}

export function nextEscalationCode() {
  return nextCode('entity:escalation', 'ESC', { start: 101, pad: 3 });
}

export function nextDailyReportCode() {
  return nextCode('entity:daily_report', 'DSR', { start: 101, pad: 3 });
}

export function nextInsuranceDailyReportCode() {
  return nextCode('entity:ins_daily_report', 'IDR', { start: 101, pad: 3 });
}

export function nextInsuranceLeadCode() {
  return nextCode('entity:ins_lead', 'INS', { start: 101, pad: 3 });
}

export function nextInsuranceAppCode() {
  return nextCode('entity:ins_app', 'APP', { start: 101, pad: 3 });
}

export function nextInsuranceReportCode() {
  return nextCode('entity:ins_report', 'ISR', { start: 101, pad: 3 });
}

export function nextInsurancePlanCode() {
  return nextCode('entity:ins_plan', 'PLN', { start: 101, pad: 3 });
}

export function nextOrderCode() {
  return nextCode('entity:store_order', 'ORD', { start: 101, pad: 3 });
}

export function nextPurchaseOrderCode() {
  return nextCode('entity:purchase_order', 'PO', { start: 101, pad: 3 });
}

export function nextFranchiseAppCode() {
  return nextCode('entity:franchise_app', 'FAP', { start: 101, pad: 3 });
}

export function nextMembershipBookingCode() {
  return nextCode('entity:membership_booking', 'MBK', { start: 101, pad: 3 });
}

export function nextRedemptionCode() {
  return nextCode('entity:redemption', 'RED', { start: 101, pad: 3 });
}

export function nextTxnCode() {
  return nextCode('entity:txn', 'TXN', { start: 101, pad: 3 });
}

export function nextRewardCode() {
  return nextCode('entity:reward', 'REW', { start: 101, pad: 3 });
}

async function syncCounterToMaxSuffix(key, values, prefix) {
  const regex = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  let maxNum = 0;
  for (const val of values) {
    const m = String(val || '').match(regex);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  if (maxNum > 0) {
    await Counter.findByIdAndUpdate(key, { $max: { seq: maxNum } }, { upsert: true });
  }
}

export async function backfillMissingCodes() {
  if (mongoose.connection.readyState !== 1) return;
  try {
    const { User } = await import('../models/User.js');
    const { ChatThread, ChatMessage } = await import('../models/SupportChat.js');

    // 1. Ensure every existing User has a unique role-based userCode
    for (const [role, prefix] of Object.entries(ROLE_PREFIX_MAP)) {
      const existingCoded = await User.find({
        role,
        userCode: { $exists: true, $nin: ['', null] },
      })
        .select('userCode')
        .lean();
      await syncCounterToMaxSuffix(
        `user:${role}`,
        existingCoded.map((u) => u.userCode),
        prefix
      );

      const missingUsers = await User.find({
        role,
        $or: [{ userCode: { $exists: false } }, { userCode: null }, { userCode: '' }],
      })
        .sort({ createdAt: 1, _id: 1 })
        .select('_id role userCode employeeCode')
        .lean();

      for (const u of missingUsers) {
        const code = await nextUserCode(role);
        await User.updateOne({ _id: u._id }, { $set: { userCode: code } });
      }
    }

    // 2. Ensure every ChatThread has a simple threadCode (QRY-101) and customerUserCode
    const existingThreads = await ChatThread.find({
      threadCode: { $exists: true, $nin: ['', null] },
    })
      .select('threadCode')
      .lean();
    await syncCounterToMaxSuffix(
      'entity:query',
      existingThreads.map((t) => t.threadCode),
      'QRY'
    );

    const threadsNeedingCode = await ChatThread.find({
      $or: [
        { threadCode: { $exists: false } },
        { threadCode: null },
        { threadCode: '' },
        { customerUserCode: { $exists: false } },
        { customerUserCode: null },
        { customerUserCode: '' },
      ],
    })
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    if (threadsNeedingCode.length > 0) {
      const customerIds = [...new Set(threadsNeedingCode.map((t) => String(t.customerId)).filter(Boolean))];
      const users = await User.find({ _id: { $in: customerIds } }).select('_id userCode').lean();
      const codeMap = new Map(users.map((u) => [String(u._id), u.userCode || '']));

      for (const t of threadsNeedingCode) {
        const updates = {};
        if (!t.threadCode) updates.threadCode = await nextQueryCode();
        if (!t.customerUserCode && codeMap.get(String(t.customerId))) {
          updates.customerUserCode = codeMap.get(String(t.customerId));
        }
        if (Object.keys(updates).length > 0) {
          await ChatThread.updateOne({ _id: t._id }, { $set: updates });
        }
      }
    }

    // 3. Backfill senderUserCode on existing ChatMessages missing it
    const msgsMissingCode = await ChatMessage.find({
      $or: [{ senderUserCode: { $exists: false } }, { senderUserCode: null }, { senderUserCode: '' }],
    })
      .limit(500)
      .select('_id senderId')
      .lean();
    if (msgsMissingCode.length > 0) {
      const senderIds = [...new Set(msgsMissingCode.map((m) => String(m.senderId)).filter(Boolean))];
      const senders = await User.find({ _id: { $in: senderIds } }).select('_id userCode').lean();
      const senderCodeMap = new Map(senders.map((u) => [String(u._id), u.userCode || '']));
      for (const m of msgsMissingCode) {
        const sc = senderCodeMap.get(String(m.senderId));
        if (sc) {
          await ChatMessage.updateOne({ _id: m._id }, { $set: { senderUserCode: sc } });
        }
      }
    }

    console.log('[ID] Role-based User IDs & simple Query IDs verified.');
  } catch (err) {
    console.warn('[ID] Backfill warning:', err.message);
  }
}
