import express from 'express';
import mongoose from 'mongoose';
import { verifyJWT, authorizeRoles, ok, fail } from '../middleware/auth.js';
import { ChatThread, ChatMessage } from '../models/SupportChat.js';
import { User } from '../models/User.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { dispatchPushToUsers } from '../utils/pushService.js';
import { nextQueryCode } from '../utils/idGenerator.js';

const router = express.Router();

router.use(verifyJWT);

function mapSenderRole(userRole) {
  if (userRole === 'admin') return 'main_admin';
  if (userRole === 'service_sup') return 'service_supervisor';
  return 'customer';
}

// GET /api/support-chat/thread/:customerId — Fetch or auto-create active chat thread + messages
router.get('/thread/:customerId', async (req, res) => {
  try {
    const rawId = String(req.params.customerId || '').trim();
    let customerId = rawId === 'me' ? req.user._id : rawId;
    if (rawId !== 'me' && !mongoose.Types.ObjectId.isValid(rawId)) {
      const byCode = await User.findOne({ userCode: rawId.toUpperCase() }).select('_id').lean();
      if (!byCode) return fail(res, 'Customer not found', 404);
      customerId = byCode._id;
    }
    if (req.user.role === 'customer' && String(customerId) !== String(req.user._id)) {
      return fail(res, 'Forbidden', 403);
    }

    let thread = await ChatThread.findOne({ customerId, status: 'open' }).lean();
    if (!thread) {
      const customerUser = await User.findById(customerId).select('name phone userCode').lean();
      const threadCode = await nextQueryCode();
      thread = await ChatThread.create({
        threadCode,
        customerId,
        customerUserCode: customerUser?.userCode || req.user.userCode || '',
        customerName: customerUser?.name || req.user.name || 'Customer',
        customerPhone: customerUser?.phone || req.user.phone || '',
        status: 'open',
      });
      thread = thread.toObject();
    } else if (!thread.threadCode || !thread.customerUserCode) {
      const customerUser = await User.findById(customerId).select('userCode').lean();
      const patch = {};
      if (!thread.threadCode) patch.threadCode = await nextQueryCode();
      if (!thread.customerUserCode && customerUser?.userCode) patch.customerUserCode = customerUser.userCode;
      if (Object.keys(patch).length > 0) {
        await ChatThread.updateOne({ _id: thread._id }, { $set: patch });
        thread = { ...thread, ...patch };
      }
    }

    const messages = await ChatMessage.find({ threadId: thread._id })
      .sort({ createdAt: 1 })
      .lean();

    return ok(res, 'Support chat thread loaded', { thread, messages });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// GET /api/support-chat/threads — List all customer chat threads for Admin & Service Supervisor
router.get('/threads', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const filter = {};
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(escaped, 'i');
      filter.$or = [
        { threadCode: re },
        { customerUserCode: re },
        { customerName: re },
        { customerPhone: re },
        { lastMessage: re },
      ];
    }
    const rawThreads = await ChatThread.find(filter)
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    // Ensure every returned thread has customerUserCode & threadCode
    const missingCustomerIds = [...new Set(rawThreads.filter((t) => !t.customerUserCode && t.customerId).map((t) => String(t.customerId)))];
    const codeMap = new Map();
    if (missingCustomerIds.length > 0) {
      const users = await User.find({ _id: { $in: missingCustomerIds } }).select('_id userCode').lean();
      for (const u of users) codeMap.set(String(u._id), u.userCode || '');
    }

    const threads = [];
    for (const t of rawThreads) {
      const patch = {};
      if (!t.threadCode) patch.threadCode = await nextQueryCode();
      if (!t.customerUserCode && codeMap.get(String(t.customerId))) {
        patch.customerUserCode = codeMap.get(String(t.customerId));
      }
      if (Object.keys(patch).length > 0) {
        ChatThread.updateOne({ _id: t._id }, { $set: patch }).catch(() => {});
        threads.push({ ...t, ...patch });
      } else {
        threads.push(t);
      }
    }

    return ok(res, 'Support chat threads loaded', { threads });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// GET /api/support-chat/threads/:threadId/messages — Load messages for a thread & reset unreadCount
router.get('/threads/:threadId/messages', authorizeRoles('admin', 'service_sup', 'customer'), async (req, res) => {
  try {
    const rawId = String(req.params.threadId || '').trim();
    const filter = mongoose.Types.ObjectId.isValid(rawId)
      ? { _id: rawId }
      : { threadCode: rawId.toUpperCase() };
    const thread = await ChatThread.findOne(filter).lean();
    if (!thread) return fail(res, 'Thread not found', 404);
    if (req.user.role === 'customer' && String(thread.customerId) !== String(req.user._id)) {
      return fail(res, 'Forbidden', 403);
    }

    if (req.user.role !== 'customer' && thread.unreadCount > 0) {
      await ChatThread.updateOne({ _id: thread._id }, { $set: { unreadCount: 0 } });
    }

    const messages = await ChatMessage.find({ threadId: thread._id }).sort({ createdAt: 1 }).lean();
    return ok(res, 'Thread messages loaded', { thread, messages });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// POST /api/support-chat/message — Save message, broadcast via WebSocket, and push notify customer
router.post('/message', authorizeRoles('customer', 'service_sup', 'admin'), async (req, res) => {
  try {
    const { threadId, customerId, text } = req.body || {};
    const cleanText = String(text || '').trim();
    if (!cleanText) return fail(res, 'Message text is required', 400);

    let thread = null;
    if (threadId) {
      const tFilter = mongoose.Types.ObjectId.isValid(threadId)
        ? { _id: threadId }
        : { threadCode: String(threadId).trim().toUpperCase() };
      thread = await ChatThread.findOne(tFilter);
    }
    let resolvedCustomerId = customerId;
    if (resolvedCustomerId && !mongoose.Types.ObjectId.isValid(resolvedCustomerId)) {
      const byCode = await User.findOne({ userCode: String(resolvedCustomerId).trim().toUpperCase() }).select('_id').lean();
      if (byCode) resolvedCustomerId = byCode._id;
    }

    if (!thread && resolvedCustomerId) {
      thread = await ChatThread.findOne({ customerId: resolvedCustomerId, status: 'open' });
    }
    if (!thread) {
      const targetCustomerId = resolvedCustomerId || req.user._id;
      const customerUser = await User.findById(targetCustomerId).select('name phone userCode').lean();
      const threadCode = await nextQueryCode();
      thread = await ChatThread.create({
        threadCode,
        customerId: targetCustomerId,
        customerUserCode: customerUser?.userCode || req.user.userCode || '',
        customerName: customerUser?.name || req.user.name || 'Customer',
        customerPhone: customerUser?.phone || req.user.phone || '',
        status: 'open',
      });
    } else if (!thread.threadCode) {
      thread.threadCode = await nextQueryCode();
    }

    const senderRole = mapSenderRole(req.user.role);
    const senderName =
      req.user.name ||
      (senderRole === 'main_admin'
        ? 'Main Admin'
        : senderRole === 'service_supervisor'
        ? 'Service Supervisor'
        : 'Customer');

    const message = await ChatMessage.create({
      threadId: thread._id,
      senderId: req.user._id,
      senderRole,
      senderUserCode: req.user.userCode || '',
      senderName,
      text: cleanText,
    });

    thread.lastMessage = cleanText;
    thread.unreadCount = senderRole === 'customer' ? (thread.unreadCount || 0) + 1 : 0;
    await thread.save();

    const payload = {
      threadId: String(thread._id),
      threadCode: thread.threadCode,
      thread: thread.toObject(),
      message: message.toObject(),
    };

    // Broadcast using the proper object signature expected by realtime.js
    emitRealtimeEvent({
      event: 'new_chat_message',
      data: payload,
      userIds: [thread.customerId],
      roles: ['admin', 'service_sup'],
    });

    // Send FCM push notification to customer when Admin or Service Supervisor replies
    if (senderRole !== 'customer') {
      dispatchPushToUsers([thread.customerId], {
        title: `Support Reply (${thread.threadCode || 'Live Chat'})`,
        body: cleanText,
        data: {
          type: 'support_chat',
          threadId: String(thread._id),
          threadCode: thread.threadCode || '',
          screen: 'LiveChat',
        },
      }).catch(() => {});
    }

    return ok(res, 'Message sent', payload);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
