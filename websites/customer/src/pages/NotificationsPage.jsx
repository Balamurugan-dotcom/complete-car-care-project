import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ArrowLeft,
  CheckCheck,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

const CATEGORIES = [
  'All',
  'Booking Updates',
  'Service Updates',
  'Payment Updates',
  'Emergency Assistance',
  'Insurance Reminders',
  'Membership Updates',
];

export default function NotificationsPage() {
  const navigate = useNavigate();
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearNotifications,
  } = useCustomer();
  const [categoryFilter, setCategoryFilter] = useState('All');

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filtered =
    categoryFilter === 'All'
      ? notifications
      : notifications.filter((n) => n.category === categoryFilter);

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-5 sm:py-8 lg:py-10 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-14 space-y-4 sm:space-y-6">
        {/* Back Button & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-1.5 sm:space-y-2 min-w-0">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#666666] hover:text-[#171717] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              Back
            </button>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#171717] flex flex-wrap items-center gap-2 sm:gap-2.5">
              <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-[#E5091B] shrink-0" strokeWidth={1.75} />
              <span>Notifications</span>
              {unreadCount > 0 && (
                <span className="text-[11px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E5091B] text-white whitespace-nowrap">
                  {unreadCount} unread
                </span>
              )}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {unreadCount > 0 && (
              <button
                onClick={() => markAllNotificationsRead()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold hover:bg-black cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                Mark All as Read
              </button>
            )}
            {notifications.length > 0 && (
              <button
                onClick={() => clearNotifications()}
                className="px-3.5 sm:px-4 py-2 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#555555] hover:text-[#E5091B] cursor-pointer whitespace-nowrap"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills (horizontal scroll on mobile, wrap on tablet/desktop) */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-2.5 sm:p-3 flex items-center gap-2 overflow-x-auto sm:flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#E5091B] text-white'
                  : 'bg-[#F5F5F5] text-[#555555] hover:bg-[#EBEBEB]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-8 sm:p-12 text-center">
            <Bell className="w-10 h-10 sm:w-12 sm:h-12 text-[#CCCCCC] mx-auto mb-3" strokeWidth={1.75} />
            <h3 className="text-base sm:text-lg font-bold text-[#171717]">No notifications</h3>
            <p className="text-xs text-[#666666] mt-1 max-w-md mx-auto">
              You are all caught up! New booking, service, and emergency updates will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 space-y-2.5 transition-shadow hover:shadow-sm ${
                  n.read ? 'border-[#EBEBEB]' : 'border-[#E5091B]/40 bg-red-50/20'
                }`}
              >
                {/* Top row: badges on left, actions pinned top-right */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 text-[11px] font-bold text-[#555555] whitespace-nowrap">
                        {n.category}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                          n.read
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-[#E5091B]'
                        }`}
                      >
                        {n.read ? 'Read' : 'Unread'}
                      </span>
                      <span className="hidden sm:inline text-xs text-[#888888] whitespace-nowrap">
                        {n.date} • {n.time}
                      </span>
                    </div>
                    <p className="sm:hidden text-[11px] text-[#888888]">
                      {n.date} • {n.time}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!n.read && (
                      <button
                        onClick={() => markNotificationRead(n.id)}
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5] cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={1.75} />
                        Mark as Read
                      </button>
                    )}
                    <button
                      onClick={() => deleteNotification(n.id)}
                      className="p-2 rounded-xl border border-[#E5E5E5] bg-white text-[#666666] hover:text-[#E5091B] hover:border-red-200 transition-colors cursor-pointer shrink-0"
                      title="Delete notification"
                      aria-label="Delete notification"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {/* Body: full card width on all screens */}
                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-[#171717] leading-snug break-words">
                    {n.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#555555] leading-relaxed break-words">
                    {n.description}
                  </p>
                </div>

                {/* Mobile-only Mark as Read button aligned right */}
                {!n.read && (
                  <div className="flex sm:hidden justify-end pt-2 border-t border-neutral-100">
                    <button
                      onClick={() => markNotificationRead(n.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={1.75} />
                      Mark as Read
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
