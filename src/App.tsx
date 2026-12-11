import React, { useCallback, useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import type {
  CampusStatePayload,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  UserSession,
} from './types/campus';
import { AdminDashboard } from './components/AdminDashboard';
import { StudentPortal } from './components/StudentPortal';
import { WorkerPortal } from './components/WorkerPortal';
import { LoginPortal } from './components/LoginPortal';
import { ComplaintDetailModal } from './components/ComplaintDetailModal';

const SESSION_STORAGE_KEY = 'cpd_session_v1';
const THEME_STORAGE_KEY = 'cpd_theme_v1';

const DEFAULT_ADMIN_SESSION: UserSession = {
  role: 'admin',
  userId: 'admin-elena',
  name: 'Dr. Elena Vance',
  subtitle: 'Facilities Director',
  initials: 'EV',
};

export default function App() {
  const [state, setState] = useState<CampusStatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [session, setSession] = useState<UserSession | null>(() => {
    try {
      const saved = localStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as UserSession;
    } catch {
      // Ignore storage error
    }
    return DEFAULT_ADMIN_SESSION;
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore
    }
    return 'light';
  });

  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const updateSession = useCallback((next: UserSession | null) => {
    setSession(next);
    try {
      if (next) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore
    }
  }, []);

  const fetchInitialState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to load campus operations data.');
      const data = (await res.json()) as CampusStatePayload;
      setState(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInitialState();

    const eventSource = new EventSource('/api/events');
    const handleEvent = (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data) as {
          state?: CampusStatePayload;
          notification?: { title: string; message: string };
        };
        if (parsed.state) {
          setState(parsed.state);
        }
        if (parsed.notification) {
          setToast({
            title: parsed.notification.title,
            message: parsed.notification.message,
          });
        }
      } catch {
        // Ignore malformed SSE ping
      }
    };

    eventSource.addEventListener('connected', handleEvent);
    eventSource.addEventListener('complaint_created', handleEvent);
    eventSource.addEventListener('complaint_assigned', handleEvent);
    eventSource.addEventListener('status_updated', handleEvent);
    eventSource.addEventListener('worker_status_changed', handleEvent);
    eventSource.addEventListener('notifications_read', handleEvent);
    eventSource.addEventListener('database_reset', handleEvent);

    return () => {
      eventSource.close();
    };
  }, [fetchInitialState]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleCreateComplaint = async (payload: {
    title: string;
    building: string;
    locationDetail: string;
    category: ComplaintCategory;
    priority: ComplaintPriority;
    description: string;
    reporterName: string;
    reporterId: string;
    aiTriageNote?: string;
  }) => {
    const res = await fetch('/api/complaints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to submit complaint.');
    if (data.state) setState(data.state);
  };

  const handleAssignWorker = async (complaintId: string, workerId: string) => {
    const res = await fetch(`/api/complaints/${encodeURIComponent(complaintId)}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workerId, actorName: session?.name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to assign worker.');
    if (data.state) setState(data.state);
  };

  const handleUpdateStatus = async (
    complaintId: string,
    status: ComplaintStatus,
    note?: string
  ) => {
    const res = await fetch(`/api/complaints/${encodeURIComponent(complaintId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, note, actorName: session?.name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update status.');
    if (data.state) setState(data.state);
  };

  const handleToggleWorkerOnline = async (workerId: string, isOnline: boolean) => {
    const res = await fetch(`/api/workers/${encodeURIComponent(workerId)}/online`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isOnline }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update worker status.');
    if (data.state) setState(data.state);
  };

  const handleMarkNotificationsRead = async () => {
    if (!session) return;
    const res = await fetch('/api/notifications/read', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: session.role, recipientId: session.userId }),
    });
    const data = await res.json();
    if (res.ok && data.state) setState(data.state);
  };

  const handleResetDatabase = async () => {
    const res = await fetch('/api/reset', { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.state) {
      setState(data.state);
      setToast({
        title: 'Database Reset',
        message: 'Baseline campus maintenance records restored.',
      });
    }
  };

  const handleQuickSwitchRole = (targetRole: 'admin' | 'student' | 'worker') => {
    if (targetRole === 'admin') {
      updateSession(DEFAULT_ADMIN_SESSION);
    } else if (targetRole === 'student') {
      updateSession({
        role: 'student',
        userId: 'student-aarav',
        name: 'Aarav Sharma',
        subtitle: 'Student · 23CS104',
        initials: 'AS',
      });
    } else {
      const worker = state?.workers[0];
      updateSession({
        role: 'worker',
        userId: worker?.id || 'w-rohan',
        name: worker?.name || 'Rohan Kulkarni',
        subtitle: `${worker?.specialty || 'Plumbing'} Tech`,
        initials: worker?.initials || 'RK',
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FF] dark:bg-[#031427] flex items-center justify-center p-6">
        <div className="bg-white dark:bg-[#0B1C30] border border-[#C4C6CF]/60 dark:border-[#44474E] rounded-lg p-6 w-full max-w-md flex flex-col gap-3">
          <div className="h-5 w-48 bg-[#EFF4FF] dark:bg-[#102034] rounded animate-pulse" />
          <div className="h-4 w-72 bg-[#EFF4FF] dark:bg-[#102034] rounded animate-pulse" />
          <div className="h-24 w-full bg-[#EFF4FF] dark:bg-[#102034] rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="min-h-screen bg-[#F8F9FF] dark:bg-[#031427] flex items-center justify-center p-6">
        <div className="bg-white dark:bg-[#0B1C30] border border-[#C4C6CF]/60 dark:border-[#44474E] rounded-lg p-6 max-w-md text-center flex flex-col gap-4">
          <p className="text-sm font-semibold text-[#BA1A1A] dark:text-[#FFB4AB]">
            {error || 'Unable to load Campus Problem Detective.'}
          </p>
          <button
            type="button"
            onClick={() => void fetchInitialState()}
            className="px-4 py-2 rounded bg-[#0051D5] text-white text-sm font-semibold"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const selectedComplaint: Complaint | null = selectedComplaintId
    ? state.complaints.find((c) => c.id === selectedComplaintId) || null
    : null;

  return (
    <>
      {!session ? (
        <LoginPortal workers={state.workers} onLogin={(next) => updateSession(next)} />
      ) : session.role === 'admin' ? (
        <AdminDashboard
          session={session}
          state={state}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onSelectComplaint={(c) => setSelectedComplaintId(c.id)}
          onAssignWorker={handleAssignWorker}
          onMarkNotificationsRead={handleMarkNotificationsRead}
          onResetDatabase={handleResetDatabase}
          onSwitchRole={(role) => handleQuickSwitchRole(role)}
          onLogout={() => updateSession(null)}
        />
      ) : session.role === 'student' ? (
        <StudentPortal
          session={session}
          state={state}
          onCreateComplaint={handleCreateComplaint}
          onSelectComplaint={(c) => setSelectedComplaintId(c.id)}
          onMarkNotificationsRead={handleMarkNotificationsRead}
          onSwitchRole={(role) => handleQuickSwitchRole(role)}
          onLogout={() => updateSession(null)}
        />
      ) : (
        <WorkerPortal
          session={session}
          state={state}
          onToggleOnline={handleToggleWorkerOnline}
          onUpdateStatus={handleUpdateStatus}
          onSelectComplaint={(c) => setSelectedComplaintId(c.id)}
          onMarkNotificationsRead={handleMarkNotificationsRead}
          onSwitchRole={(role) => handleQuickSwitchRole(role)}
          onLogout={() => updateSession(null)}
        />
      )}

      {selectedComplaint && session && (
        <ComplaintDetailModal
          complaint={selectedComplaint}
          workers={state.workers}
          role={session.role}
          onClose={() => setSelectedComplaintId(null)}
          onAssignWorker={handleAssignWorker}
          onUpdateStatus={handleUpdateStatus}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#00142F] text-white border border-[#316BF3]/50 rounded-lg shadow-lg p-4 flex items-start gap-3"
        >
          <Bell className="w-4 h-4 text-[#B4C5FF] mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white">{toast.title}</p>
            <p className="text-xs text-[#D5E3FF] mt-0.5">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-[#D5E3FF] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}
