import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  LogOut,
  Menu,
  ShieldCheck,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import type {
  CampusStatePayload,
  Complaint,
  ComplaintStatus,
  UserSession,
} from '../types/campus';
import { PriorityTag, StatusTag } from './StatusBadge';

interface WorkerPortalProps {
  session: UserSession;
  state: CampusStatePayload;
  onToggleOnline: (workerId: string, isOnline: boolean) => Promise<void>;
  onUpdateStatus: (
    complaintId: string,
    status: ComplaintStatus,
    note?: string
  ) => Promise<void>;
  onSelectComplaint: (complaint: Complaint) => void;
  onMarkNotificationsRead: () => Promise<void>;
  onSwitchRole: (role: 'admin' | 'student') => void;
  onLogout: () => void;
}

export function WorkerPortal({
  session,
  state,
  onToggleOnline,
  onUpdateStatus,
  onSelectComplaint,
  onMarkNotificationsRead,
  onSwitchRole,
  onLogout,
}: WorkerPortalProps) {
  const [activeTab, setActiveTab] = useState<'active' | 'completed' | 'notifications'>('active');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [noteByTicket, setNoteByTicket] = useState<Record<string, string>>({});
  const [busyTicket, setBusyTicket] = useState<string | null>(null);

  const worker = useMemo(
    () => state.workers.find((w) => w.id === session.userId) || state.workers[0],
    [state.workers, session.userId]
  );

  const assignedToMe = useMemo(
    () => state.complaints.filter((c) => c.assignedWorkerId === worker.id),
    [state.complaints, worker.id]
  );

  const activeJobs = assignedToMe.filter((c) => c.status !== 'Resolved');
  const completedJobs = assignedToMe.filter((c) => c.status === 'Resolved');

  const workerNotifications = state.notifications.filter(
    (n) => n.recipientRole === 'worker' && (!n.recipientId || n.recipientId === worker.id)
  );
  const unreadCount = workerNotifications.filter((n) => !n.read).length;

  const handleToggleDuty = async () => {
    setTogglingOnline(true);
    try {
      await onToggleOnline(worker.id, !worker.isOnline);
    } finally {
      setTogglingOnline(false);
    }
  };

  const handleAction = async (complaintId: string, nextStatus: ComplaintStatus) => {
    setBusyTicket(complaintId);
    try {
      await onUpdateStatus(complaintId, nextStatus, noteByTicket[complaintId]);
    } finally {
      setBusyTicket(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8F9FF] dark:bg-[#031427] text-[#0B1C30] dark:text-[#D3E4FE]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#00142F]/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#00142F] text-white flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 lg:static lg:min-h-screen shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 flex flex-col gap-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#0051D5] text-white shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-base font-semibold text-white leading-tight whitespace-nowrap">
                  Campus Detective
                </span>
                <span className="font-label text-xs font-semibold text-[#D5E3FF] whitespace-nowrap">
                  Worker Console
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden text-[#D5E3FF] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav aria-label="Worker Sidebar" className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('active');
                setSidebarOpen(false);
              }}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded text-left transition-colors whitespace-nowrap ${
                activeTab === 'active'
                  ? 'bg-[#0051D5] text-white'
                  : 'text-[#D5E3FF] hover:bg-[#0F294A] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Wrench className="w-4 h-4 shrink-0" />
                <span className="font-label text-sm font-semibold">Assigned Jobs</span>
              </span>
              <span className="font-mono text-xs tabular-nums">{activeJobs.length}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('notifications');
                setSidebarOpen(false);
                if (unreadCount > 0) void onMarkNotificationsRead();
              }}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded text-left transition-colors whitespace-nowrap ${
                activeTab === 'notifications'
                  ? 'bg-[#0051D5] text-white'
                  : 'text-[#D5E3FF] hover:bg-[#0F294A] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Bell className="w-4 h-4 shrink-0" />
                <span className="font-label text-sm font-semibold">Dispatch Alerts</span>
              </span>
              {unreadCount > 0 && (
                <span className="font-mono text-xs tabular-nums bg-[#BA1A1A] text-white px-1.5 rounded">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('completed');
                setSidebarOpen(false);
              }}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded text-left transition-colors whitespace-nowrap ${
                activeTab === 'completed'
                  ? 'bg-[#0051D5] text-white'
                  : 'text-[#D5E3FF] hover:bg-[#0F294A] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                <span className="font-label text-sm font-semibold">Resolved History</span>
              </span>
              <span className="font-mono text-xs tabular-nums">{completedJobs.length}</span>
            </button>
          </nav>
        </div>

        <div className="p-6 border-t border-[#0F294A] flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#0051D5] text-white font-label text-xs font-semibold shrink-0">
              {worker.initials}
            </span>
            <div className="min-w-0">
              <p className="font-label text-sm font-semibold text-white truncate">
                {worker.name}
              </p>
              <p className="font-body text-xs text-[#D5E3FF] truncate">
                {worker.specialty}
              </p>
            </div>
          </div>

          <div className="pt-1 flex flex-col gap-1">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onSwitchRole('admin')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0F294A] text-[#D5E3FF] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchRole('student')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0F294A] text-[#D5E3FF] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Student</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-3 px-3.5 py-2 rounded text-[#D5E3FF] hover:bg-[#0F294A] hover:text-white transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="font-label text-sm font-semibold">Logout</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white dark:bg-[#0B1C30] border-b border-[#C4C6CF]/60 dark:border-[#44474E] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-[#C4C6CF] dark:border-[#44474E]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-headline text-2xl font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                Field Operations Desk
              </h1>
              <p className="font-body text-xs text-[#44474E] dark:text-[#C4C6CF]">
                {worker.shift} · Toggle availability to receive real-time admin dispatches.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={togglingOnline}
            onClick={handleToggleDuty}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold transition-colors shadow-sm whitespace-nowrap shrink-0 ${
              worker.isOnline
                ? 'bg-[#DCFCE7] text-[#064E2B] hover:bg-[#BBF7D0]'
                : 'bg-[#0051D5] text-white hover:bg-[#316BF3]'
            }`}
          >
            {worker.isOnline ? (
              <>
                <Wifi className="w-4 h-4" />
                <span>Online for Dispatch (Go Offline)</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4" />
                <span>Offline — Click to Go Online</span>
              </>
            )}
          </button>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto flex flex-col gap-6">
          {unreadCount > 0 && activeTab !== 'notifications' && (
            <div className="p-4 rounded-lg bg-[#DBE1FF] text-[#002A78] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <Bell className="w-4 h-4 shrink-0" />
                <span>{workerNotifications[0]?.message}</span>
              </div>
              <button
                type="button"
                onClick={() => void onMarkNotificationsRead()}
                className="text-xs font-semibold underline whitespace-nowrap"
              >
                Acknowledge
              </button>
            </div>
          )}

          {activeTab === 'active' && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-xl font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                  Active Assignments ({activeJobs.length})
                </h2>
                <span className="font-mono text-xs text-[#44474E] dark:text-[#C4C6CF] tabular-nums">
                  {worker.completedThisWeek} resolved this week
                </span>
              </div>

              {activeJobs.length === 0 ? (
                <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-8 text-center">
                  <CheckCircle2 className="w-8 h-8 text-[#0D7A43] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    No active tickets in your queue
                  </p>
                  <p className="text-xs text-[#44474E] dark:text-[#C4C6CF] mt-1">
                    Keep your status Online so Admin can assign incoming campus complaints.
                  </p>
                </div>
              ) : (
                activeJobs.map((job) => (
                  <article
                    key={job.id}
                    className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-medium text-[#0051D5] dark:text-[#B4C5FF] tabular-nums">
                            {job.id}
                          </span>
                          <span className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                            · {job.locationDetail} · Reported by {job.reporterName}
                          </span>
                        </div>
                        <h3 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                          {job.title}
                        </h3>
                        <p className="text-sm text-[#44474E] dark:text-[#C4C6CF] mt-1">
                          {job.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <PriorityTag priority={job.priority} />
                        <StatusTag status={job.status} />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-3 border-t border-[#C4C6CF]/40 dark:border-[#44474E]">
                      <input
                        type="text"
                        value={noteByTicket[job.id] || ''}
                        onChange={(e) =>
                          setNoteByTicket((prev) => ({ ...prev, [job.id]: e.target.value }))
                        }
                        placeholder="Add field repair note for student tracking..."
                        className="flex-1 rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3 py-2 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        {job.status !== 'In Progress' && (
                          <button
                            type="button"
                            disabled={busyTicket === job.id}
                            onClick={() => handleAction(job.id, 'In Progress')}
                            className="px-3.5 py-2 rounded border border-[#0051D5] text-[#0051D5] dark:text-[#B4C5FF] hover:bg-[#EFF4FF] dark:hover:bg-[#102034] text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            Start Repair
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyTicket === job.id}
                          onClick={() => handleAction(job.id, 'Resolved')}
                          className="px-3.5 py-2 rounded bg-[#0D7A43] text-white hover:bg-[#064E2B] text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          Mark Resolved
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectComplaint(job)}
                          className="px-3 py-2 rounded bg-[#EFF4FF] dark:bg-[#102034] text-[#00142F] dark:text-[#D3E4FE] text-xs font-semibold whitespace-nowrap"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </section>
          )}

          {activeTab === 'notifications' && (
            <section className="flex flex-col gap-3">
              <h2 className="font-headline text-xl font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                Real-Time Dispatch Notifications
              </h2>
              {workerNotifications.length === 0 ? (
                <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-8 text-center text-sm text-[#44474E] dark:text-[#C4C6CF]">
                  No dispatch notifications yet.
                </div>
              ) : (
                workerNotifications.map((n) => (
                  <div
                    key={n.id}
                    className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                        {n.title}
                      </p>
                      <p className="text-xs text-[#44474E] dark:text-[#C4C6CF] mt-0.5">
                        {n.message}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#44474E] dark:text-[#C4C6CF] tabular-nums shrink-0">
                      {new Date(n.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))
              )}
            </section>
          )}

          {activeTab === 'completed' && (
            <section className="flex flex-col gap-4">
              <h2 className="font-headline text-xl font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                Resolved Tickets ({completedJobs.length})
              </h2>
              {completedJobs.length === 0 ? (
                <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-8 text-center text-sm text-[#44474E] dark:text-[#C4C6CF]">
                  Completed tickets assigned to you will appear here.
                </div>
              ) : (
                completedJobs.map((job) => (
                  <article
                    key={job.id}
                    onClick={() => onSelectComplaint(job)}
                    className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-5 cursor-pointer hover:border-[#0051D5] transition-colors flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <span className="font-mono text-xs text-[#0051D5] dark:text-[#B4C5FF] tabular-nums">
                        {job.id}
                      </span>
                      <h3 className="font-title text-base font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                        {job.title}
                      </h3>
                      {job.resolutionNote && (
                        <p className="text-xs text-[#0D7A43] dark:text-[#DCFCE7] mt-1">
                          {job.resolutionNote}
                        </p>
                      )}
                    </div>
                    <StatusTag status={job.status} />
                  </article>
                ))
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
