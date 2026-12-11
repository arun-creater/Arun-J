import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeftRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileBarChart,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tags,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AiInsightsResult,
  AiTriageResult,
  CampusStatePayload,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  UserSession,
} from '../types/campus';
import { PriorityTag, StatusTag } from './StatusBadge';

export type AdminTab =
  | 'overview'
  | 'complaints'
  | 'assign'
  | 'categories'
  | 'analytics'
  | 'reports'
  | 'settings';

interface AdminDashboardProps {
  session: UserSession;
  state: CampusStatePayload;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectComplaint: (complaint: Complaint) => void;
  onAssignWorker: (complaintId: string, workerId: string) => Promise<void>;
  onMarkNotificationsRead: () => Promise<void>;
  onResetDatabase: () => Promise<void>;
  onSwitchRole: (role: 'student' | 'worker') => void;
  onLogout: () => void;
}

export function AdminDashboard({
  session,
  state,
  theme,
  onToggleTheme,
  onSelectComplaint,
  onAssignWorker,
  onMarkNotificationsRead,
  onResetDatabase,
  onSwitchRole,
  onLogout,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Complaint Management filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ComplaintCategory>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | ComplaintPriority>('All');

  // Assign Staff state
  const [quickWorkerMap, setQuickWorkerMap] = useState<Record<string, string>>({});
  const [assignError, setAssignError] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  // AI Analytics state
  const [insights, setInsights] = useState<AiInsightsResult | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  const [triageTitle, setTriageTitle] = useState('');
  const [triageBuilding, setTriageBuilding] = useState('Science Block');
  const [triageDesc, setTriageDesc] = useState('');
  const [triageResult, setTriageResult] = useState<AiTriageResult | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);

  // Settings feedback
  const [resetting, setResetting] = useState(false);

  const { stats, complaints, workers, notifications } = state;
  const onlineWorkers = workers.filter((w) => w.isOnline);
  const adminNotifications = notifications.filter((n) => n.recipientRole === 'admin');
  const unreadCount = adminNotifications.filter((n) => !n.read).length;

  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (priorityFilter !== 'All' && c.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.id.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.building.toLowerCase().includes(q) ||
          (c.assignedWorkerName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [complaints, statusFilter, categoryFilter, priorityFilter, searchQuery]);

  const unassignedComplaints = useMemo(
    () => complaints.filter((c) => c.status === 'Awaiting Triage'),
    [complaints]
  );

  const maxWeeklySubmitted = useMemo(
    () => Math.max(...stats.weeklyStats.map((d) => d.submitted), 85),
    [stats.weeklyStats]
  );

  const categoryColorMap: Record<ComplaintCategory, string> = {
    Plumbing: 'bg-[#0051D5] dark:bg-[#B4C5FF]',
    'Electrical & Lighting': 'bg-[#00142F] dark:bg-[#D3E4FE]',
    'IT & Classroom AV': 'bg-[#0051D5] dark:bg-[#60A5FA]',
    'HVAC & Ventilation': 'bg-[#B45309] dark:bg-[#F2BC8B]',
  };

  const handleQuickAssign = async (complaintId: string) => {
    const workerId = quickWorkerMap[complaintId] || onlineWorkers[0]?.id;
    if (!workerId) {
      setAssignError('No online workers are currently available. Ask a worker to Go Online.');
      return;
    }
    setAssigningId(complaintId);
    setAssignError(null);
    try {
      await onAssignWorker(complaintId, workerId);
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : 'Assignment failed.');
    } finally {
      setAssigningId(null);
    }
  };

  const handleRunInsights = async () => {
    setInsightsLoading(true);
    setInsightsError(null);
    try {
      const res = await fetch('/api/ai/insights', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI analytics.');
      }
      setInsights(data as AiInsightsResult);
    } catch (err) {
      setInsightsError(err instanceof Error ? err.message : 'AI analytics request failed.');
    } finally {
      setInsightsLoading(false);
    }
  };

  const handleTestTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    setTriageLoading(true);
    setTriageError(null);
    try {
      const res = await fetch('/api/ai/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: triageTitle,
          building: triageBuilding,
          description: triageDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI triage failed.');
      }
      setTriageResult(data as AiTriageResult);
    } catch (err) {
      setTriageError(err instanceof Error ? err.message : 'AI triage failed.');
    } finally {
      setTriageLoading(false);
    }
  };

  const handleDownloadCsv = () => {
    const headers = ['Ticket ID', 'Title', 'Building', 'Category', 'Priority', 'Status', 'Assigned Staff', 'Created At'];
    const rows = complaints.map((c) => [
      c.id,
      `"${c.title.replace(/"/g, '""')}"`,
      `"${c.building}"`,
      `"${c.category}"`,
      c.priority,
      c.status,
      `"${c.assignedWorkerName || 'Unassigned'}"`,
      c.createdAt,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'campus-complaints-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'complaints', label: 'All Complaints', icon: Inbox },
    { id: 'assign', label: 'Assign Staff', icon: Users },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'analytics', label: 'AI Analytics', icon: Sparkles },
    { id: 'reports', label: 'Weekly Reports', icon: FileBarChart },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const headerCopy: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Admin Overview',
      subtitle: 'Real-time campus maintenance operations and AI triage telemetry.',
    },
    complaints: {
      title: 'All Complaints',
      subtitle: 'Search, filter, inspect timelines, and dispatch tickets across campus buildings.',
    },
    assign: {
      title: 'Assign Staff',
      subtitle: 'Select online field technicians and dispatch unassigned complaints with live alerts.',
    },
    categories: {
      title: 'Maintenance Categories',
      subtitle: 'Category distribution, active backlogs, and average SLA turnaround times.',
    },
    analytics: {
      title: 'AI Analytics',
      subtitle: 'Gemini-powered operational triage, hotspot detection, and dispatch insights.',
    },
    reports: {
      title: 'Weekly Reports',
      subtitle: '7-day submission vs. resolution volume and exportable compliance logs.',
    },
    settings: {
      title: 'Console Settings',
      subtitle: 'Theme appearance, portal testing switches, and database controls.',
    },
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

      {/* Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#00142F] text-white flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 lg:static lg:min-h-screen shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 flex flex-col gap-8">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="flex items-center gap-3 text-left"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#0051D5] text-white shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-base font-semibold text-white leading-tight whitespace-nowrap">
                  Campus Detective
                </span>
                <span className="font-label text-xs font-semibold text-[#D5E3FF] whitespace-nowrap">
                  Admin Console
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden text-[#D5E3FF] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav aria-label="Admin Sidebar" className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded text-left transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0051D5] text-white'
                      : 'text-[#D5E3FF] hover:bg-[#0F294A] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="font-label text-sm font-semibold">{item.label}</span>
                  </span>
                  {item.id === 'assign' && unassignedComplaints.length > 0 && (
                    <span className="font-mono text-xs tabular-nums text-[#D5E3FF]">
                      {unassignedComplaints.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6 border-t border-[#0F294A] flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#0051D5] text-white font-label text-xs font-semibold shrink-0">
              {session.initials}
            </span>
            <div className="min-w-0">
              <p className="font-label text-sm font-semibold text-white truncate">
                {session.name}
              </p>
              <p className="font-body text-xs text-[#D5E3FF] truncate">
                {session.subtitle}
              </p>
            </div>
          </div>

          <div className="pt-1 flex flex-col gap-1">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onSwitchRole('student')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0F294A] text-[#D5E3FF] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
                title="Preview Student Portal"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchRole('worker')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0F294A] text-[#D5E3FF] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
                title="Preview Worker Console"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Worker</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-3 px-3.5 py-2 rounded text-[#D5E3FF] hover:bg-[#0F294A] hover:text-white transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-label text-sm font-semibold">Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white dark:bg-[#0B1C30] border-b border-[#C4C6CF]/60 dark:border-[#44474E] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-[#C4C6CF] dark:border-[#44474E] text-[#00142F] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-headline text-2xl font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                {headerCopy[activeTab].title}
              </h1>
              <p className="font-body text-xs text-[#44474E] dark:text-[#C4C6CF]">
                {headerCopy[activeTab].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                if (!notifOpen && unreadCount > 0) {
                  void onMarkNotificationsRead();
                }
              }}
              aria-label="Open real-time notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded border border-[#C4C6CF]/80 dark:border-[#44474E] text-[#00142F] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#BA1A1A] text-white font-mono text-[11px] flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('complaints')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#0051D5] text-white hover:bg-[#316BF3] transition-colors shadow-sm shrink-0 whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-sm font-semibold">Manage Queue</span>
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 z-30 w-80 bg-white dark:bg-[#0B1C30] border border-[#C4C6CF] dark:border-[#44474E] rounded-lg shadow-lg p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Operations Alerts
                  </h2>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[#44474E] dark:text-[#C4C6CF] hover:underline"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto flex flex-col gap-2">
                  {adminNotifications.length === 0 ? (
                    <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                      No notifications yet.
                    </p>
                  ) : (
                    adminNotifications.slice(0, 6).map((n) => (
                      <div
                        key={n.id}
                        className="p-2.5 rounded bg-[#EFF4FF] dark:bg-[#102034] border border-[#C4C6CF]/40 dark:border-[#44474E]"
                      >
                        <p className="text-xs font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                          {n.title}
                        </p>
                        <p className="text-xs text-[#44474E] dark:text-[#C4C6CF] mt-0.5">
                          {n.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-8">
          {activeTab === 'overview' && (
            <>
              {/* KPI Cards */}
              <section
                aria-label="Operations Metrics"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch"
              >
                <article className="h-full bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-3">
                  <header className="flex items-center justify-between">
                    <h2 className="font-label text-sm font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                      Total Complaints
                    </h2>
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#EFF4FF] dark:bg-[#102034] text-[#0051D5] dark:text-[#B4C5FF]">
                      <ClipboardList className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </header>
                  <p className="font-headline text-[32px] leading-[40px] font-bold text-[#00142F] dark:text-[#D3E4FE] tabular-nums">
                    {stats.totalComplaints}
                  </p>
                  <p className="font-body text-xs text-[#0D7A43] dark:text-[#DCFCE7]">
                    +12% resolved vs. last month
                  </p>
                </article>

                <article className="h-full bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-3">
                  <header className="flex items-center justify-between">
                    <h2 className="font-label text-sm font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                      Pending Complaints
                    </h2>
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#FEF3C7] dark:bg-[#402100] text-[#78350F] dark:text-[#F2BC8B]">
                      <Clock className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </header>
                  <p className="font-headline text-[32px] leading-[40px] font-bold text-[#00142F] dark:text-[#D3E4FE] tabular-nums">
                    {stats.pendingComplaints}
                  </p>
                  <p className="font-body text-xs text-[#44474E] dark:text-[#C4C6CF] tabular-nums">
                    {stats.assignedCount} assigned, {stats.awaitingTriageCount} awaiting triage
                  </p>
                </article>

                <article className="h-full bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-3">
                  <header className="flex items-center justify-between">
                    <h2 className="font-label text-sm font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                      Critical Issues
                    </h2>
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#FFDAD6] dark:bg-[#93000A] text-[#93000A] dark:text-[#FFDAD6]">
                      <AlertOctagon className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </header>
                  <p className="font-headline text-[32px] leading-[40px] font-bold text-[#BA1A1A] dark:text-[#FFB4AB] tabular-nums">
                    {stats.criticalIssues}
                  </p>
                  <p className="font-body text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    Immediate dispatch required
                  </p>
                </article>

                <article className="h-full bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-3">
                  <header className="flex items-center justify-between">
                    <h2 className="font-label text-sm font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                      Resolved Complaints
                    </h2>
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#DCFCE7] dark:bg-[#064E2B] text-[#064E2B] dark:text-[#DCFCE7]">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </header>
                  <p className="font-headline text-[32px] leading-[40px] font-bold text-[#00142F] dark:text-[#D3E4FE] tabular-nums">
                    {stats.resolvedComplaints}
                  </p>
                  <p className="font-body text-xs text-[#44474E] dark:text-[#C4C6CF] tabular-nums">
                    {stats.slaCompliancePct}% SLA compliance
                  </p>
                </article>
              </section>

              {/* Charts Row: Weekly Statistics + Category Distribution */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <article className="lg:col-span-7 bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                        Weekly Complaint Statistics
                      </h2>
                      <p className="font-body text-xs text-[#44474E] dark:text-[#C4C6CF]">
                        Submitted vs. resolved tickets over the last 7 days
                      </p>
                    </div>
                    <span className="font-mono text-xs font-medium text-[#0051D5] dark:text-[#B4C5FF] whitespace-nowrap shrink-0">
                      Dec 5 – Dec 11
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-3 items-end h-48 pt-4">
                    {stats.weeklyStats.map((dayItem, idx) => {
                      const heightPct = Math.max(
                        18,
                        Math.round((dayItem.submitted / maxWeeklySubmitted) * 100)
                      );
                      const isPeak = idx === 2;
                      const isWeekend = idx >= 5;
                      return (
                        <div
                          key={dayItem.day}
                          className="group flex flex-col items-center gap-2 h-full justify-end relative"
                        >
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none absolute -top-2 bg-[#00142F] text-white font-mono text-[11px] px-2 py-1 rounded whitespace-nowrap z-10 tabular-nums">
                            {dayItem.submitted} in · {dayItem.resolved} fixed
                          </div>
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full max-w-[36px] rounded-t transition-transform duration-150 group-hover:scale-y-105 origin-bottom ${
                              isPeak
                                ? 'bg-[#00142F] dark:bg-[#B0C8F1]'
                                : isWeekend
                                  ? 'bg-[#D3E4FE] dark:bg-[#26364A]'
                                  : 'bg-[#0051D5] dark:bg-[#316BF3]'
                            }`}
                          />
                          <span className="font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                            {dayItem.day}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </article>

                <article className="lg:col-span-5 bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-5">
                  <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Category Distribution
                  </h2>
                  <div className="flex flex-col gap-4">
                    {stats.categoryDistribution.map((cat) => (
                      <button
                        key={cat.category}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(cat.category);
                          setActiveTab('complaints');
                        }}
                        className="flex flex-col gap-1.5 text-left group"
                      >
                        <div className="flex justify-between w-full">
                          <span className="font-label text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] group-hover:text-[#0051D5] transition-colors">
                            {cat.category}
                          </span>
                          <span className="font-mono text-xs font-medium text-[#00142F] dark:text-[#D3E4FE] tabular-nums">
                            {cat.percentage}%
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#EFF4FF] dark:bg-[#102034] overflow-hidden">
                          <div
                            style={{ width: `${cat.percentage}%` }}
                            className={`h-full rounded-full ${categoryColorMap[cat.category]}`}
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                </article>
              </section>

              {/* Priority Distribution & Campus Problem Locations */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <article className="lg:col-span-5 bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-4">
                  <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Priority Distribution
                  </h2>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-4 rounded-md bg-[#FFDAD6] text-[#93000A] dark:bg-[#93000A] dark:text-[#FFDAD6] flex flex-col gap-1">
                      <span className="font-headline text-2xl font-semibold tabular-nums">
                        {stats.priorityDistribution.highPct}%
                      </span>
                      <span className="font-label text-xs font-semibold">
                        High / Critical
                      </span>
                    </div>
                    <div className="p-4 rounded-md bg-[#FEF3C7] text-[#78350F] dark:bg-[#402100] dark:text-[#F2BC8B] flex flex-col gap-1">
                      <span className="font-headline text-2xl font-semibold tabular-nums">
                        {stats.priorityDistribution.mediumPct}%
                      </span>
                      <span className="font-label text-xs font-semibold">
                        Medium
                      </span>
                    </div>
                    <div className="p-4 rounded-md bg-[#DCFCE7] text-[#064E2B] dark:bg-[#064E2B] dark:text-[#DCFCE7] flex flex-col gap-1">
                      <span className="font-headline text-2xl font-semibold tabular-nums">
                        {stats.priorityDistribution.lowPct}%
                      </span>
                      <span className="font-label text-xs font-semibold">
                        Low
                      </span>
                    </div>
                  </div>
                </article>

                <article className="lg:col-span-7 bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-4">
                  <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Campus Problem Locations
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {stats.buildingHotspots.map((spot) => (
                      <button
                        key={spot.building}
                        type="button"
                        onClick={() => {
                          setSearchQuery(spot.building);
                          setActiveTab('complaints');
                        }}
                        className="p-4 rounded-md bg-[#EFF4FF] dark:bg-[#102034] border border-[#C4C6CF]/40 dark:border-[#44474E] text-left hover:border-[#0051D5] transition-colors"
                      >
                        <p className="font-label text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                          {spot.building}
                        </p>
                        <p className="font-headline text-xl font-semibold text-[#0051D5] dark:text-[#B4C5FF] tabular-nums mt-1">
                          {spot.openCount} open
                        </p>
                        <p className="font-body text-xs text-[#44474E] dark:text-[#C4C6CF]">
                          {spot.note}
                        </p>
                      </button>
                    ))}
                  </div>
                </article>
              </section>

              {/* Recent Complaints Table */}
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-headline text-xl font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Recent Complaints
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('complaints')}
                    className="text-xs font-semibold text-[#0051D5] dark:text-[#B4C5FF] hover:underline whitespace-nowrap"
                  >
                    View all {complaints.length} live tickets
                  </button>
                </div>
                <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] shadow-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#C4C6CF]/60 dark:border-[#44474E] bg-[#EFF4FF]/60 dark:bg-[#102034]">
                        <th scope="col" className="px-5 py-3.5">
                          <span className="font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                            Complaint ID
                          </span>
                        </th>
                        <th scope="col" className="px-5 py-3.5">
                          <span className="font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                            Issue &amp; Building
                          </span>
                        </th>
                        <th scope="col" className="px-5 py-3.5">
                          <span className="font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                            Priority
                          </span>
                        </th>
                        <th scope="col" className="px-5 py-3.5">
                          <span className="font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                            Status
                          </span>
                        </th>
                        <th scope="col" className="px-5 py-3.5">
                          <span className="font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                            Assigned Staff
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C4C6CF]/40 dark:divide-[#44474E]/60">
                      {complaints.slice(0, 5).map((item) => (
                        <tr
                          key={item.id}
                          onClick={() => onSelectComplaint(item)}
                          className="hover:bg-[#EFF4FF]/40 dark:hover:bg-[#102034] transition-colors cursor-pointer"
                        >
                          <td className="px-5 py-4">
                            <span className="font-mono text-xs font-medium text-[#00142F] dark:text-[#D3E4FE] tabular-nums">
                              {item.id}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-body text-sm text-[#0B1C30] dark:text-[#D3E4FE] font-medium">
                              {item.title}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <PriorityTag priority={item.priority} />
                          </td>
                          <td className="px-5 py-4">
                            <StatusTag status={item.status} />
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-body text-sm text-[#44474E] dark:text-[#C4C6CF]">
                              {item.assignedWorkerName || 'Unassigned'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {activeTab === 'complaints' && (
            <section className="flex flex-col gap-6">
              <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-5 shadow-sm flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="w-4 h-4 text-[#74777F] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search ticket ID, building, issue, or staff..."
                      className="w-full pl-9 pr-3 py-2 rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] text-sm text-[#0B1C30] dark:text-[#D3E4FE] focus:outline-none focus:ring-2 focus:ring-[#0051D5]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Filter by category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value as 'All' | ComplaintCategory)}
                      className="rounded border border-[#C4C6CF] dark:border-[#44474E] bg-white dark:bg-[#031427] px-3 py-2 text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE]"
                    >
                      <option value="All">All Categories</option>
                      <option value="Plumbing">Plumbing</option>
                      <option value="Electrical & Lighting">Electrical &amp; Lighting</option>
                      <option value="IT & Classroom AV">IT &amp; Classroom AV</option>
                      <option value="HVAC & Ventilation">HVAC &amp; Ventilation</option>
                    </select>
                    <select
                      aria-label="Filter by priority"
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value as 'All' | ComplaintPriority)}
                      className="rounded border border-[#C4C6CF] dark:border-[#44474E] bg-white dark:bg-[#031427] px-3 py-2 text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE]"
                    >
                      <option value="All">All Priorities</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFF4FF] dark:bg-[#102034] rounded-md w-fit">
                  {(['All', 'Awaiting Triage', 'Assigned', 'In Progress', 'Resolved'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          statusFilter === st
                            ? 'bg-white dark:bg-[#0B1C30] text-[#00142F] dark:text-[#D3E4FE] shadow-sm'
                            : 'text-[#44474E] dark:text-[#C4C6CF] hover:text-[#00142F] dark:hover:text-white'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#C4C6CF]/60 dark:border-[#44474E] bg-[#EFF4FF]/60 dark:bg-[#102034]">
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                        Complaint ID
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                        Issue &amp; Building
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                        Category
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                        Priority
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                        Status
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                        Assigned Staff
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C4C6CF]/40 dark:divide-[#44474E]/60">
                    {filteredComplaints.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#44474E] dark:text-[#C4C6CF]">
                          No complaints match the current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredComplaints.map((c) => (
                        <tr
                          key={c.id}
                          className="hover:bg-[#EFF4FF]/40 dark:hover:bg-[#102034] transition-colors"
                        >
                          <td className="px-5 py-4 font-mono text-xs font-medium text-[#00142F] dark:text-[#D3E4FE] tabular-nums">
                            {c.id}
                          </td>
                          <td className="px-5 py-4">
                            <p className="text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE]">
                              {c.title}
                            </p>
                            <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                              {c.locationDetail} · Reported by {c.reporterName}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                            {c.category}
                          </td>
                          <td className="px-5 py-4">
                            <PriorityTag priority={c.priority} />
                          </td>
                          <td className="px-5 py-4">
                            <StatusTag status={c.status} />
                          </td>
                          <td className="px-5 py-4 text-sm text-[#44474E] dark:text-[#C4C6CF]">
                            {c.assignedWorkerName || 'Awaiting Dispatch'}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => onSelectComplaint(c)}
                              className="px-3 py-1.5 rounded bg-[#EFF4FF] dark:bg-[#102034] text-[#0051D5] dark:text-[#B4C5FF] hover:bg-[#DBE1FF] dark:hover:bg-[#1B2B3F] text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              {c.status === 'Awaiting Triage' ? 'Assign Worker' : 'Inspect'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'assign' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-xl font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Unassigned Queue ({unassignedComplaints.length})
                  </h2>
                  <span className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    Only Online workers can receive dispatch alerts
                  </span>
                </div>

                {assignError && (
                  <div className="p-3 rounded bg-[#FFDAD6] text-[#93000A] text-sm font-medium">
                    {assignError}
                  </div>
                )}

                {unassignedComplaints.length === 0 ? (
                  <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-8 text-center">
                    <CheckCircle2 className="w-8 h-8 text-[#0D7A43] mx-auto mb-2" />
                    <p className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                      All live tickets have been dispatched
                    </p>
                    <p className="text-xs text-[#44474E] dark:text-[#C4C6CF] mt-1">
                      New complaints submitted from the Student Portal will appear here automatically.
                    </p>
                  </div>
                ) : (
                  unassignedComplaints.map((c) => {
                    const selectedW = quickWorkerMap[c.id] || onlineWorkers[0]?.id || '';
                    return (
                      <article
                        key={c.id}
                        className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-5 shadow-sm flex flex-col gap-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-xs font-medium text-[#0051D5] dark:text-[#B4C5FF] tabular-nums">
                                {c.id}
                              </span>
                              <span className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                                · {c.category}
                              </span>
                            </div>
                            <h3 className="font-title text-base font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                              {c.title}
                            </h3>
                            <p className="text-xs text-[#44474E] dark:text-[#C4C6CF] mt-1">
                              {c.description}
                            </p>
                          </div>
                          <PriorityTag priority={c.priority} />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#C4C6CF]/40 dark:border-[#44474E]">
                          <select
                            aria-label={`Select online worker for ${c.id}`}
                            value={selectedW}
                            onChange={(e) =>
                              setQuickWorkerMap((prev) => ({ ...prev, [c.id]: e.target.value }))
                            }
                            className="flex-1 min-w-[200px] rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3 py-2 text-xs font-medium text-[#0B1C30] dark:text-[#D3E4FE]"
                          >
                            {onlineWorkers.length === 0 ? (
                              <option value="">No online workers available</option>
                            ) : (
                              onlineWorkers.map((w) => (
                                <option key={w.id} value={w.id}>
                                  {w.name} — {w.specialty} (Online)
                                </option>
                              ))
                            )}
                          </select>

                          <button
                            type="button"
                            disabled={onlineWorkers.length === 0 || assigningId === c.id}
                            onClick={() => handleQuickAssign(c.id)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#0051D5] text-white hover:bg-[#316BF3] disabled:opacity-50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                          >
                            <UserCheck className="w-4 h-4" />
                            <span>{assigningId === c.id ? 'Assigning...' : 'Assign Complaint'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Live Worker Roster
                  </h2>
                  <span className="font-mono text-xs text-[#0D7A43] dark:text-[#DCFCE7] tabular-nums">
                    {onlineWorkers.length}/{workers.length} online
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {workers.map((worker) => {
                    const activeJobs = complaints.filter(
                      (c) => c.assignedWorkerId === worker.id && c.status !== 'Resolved'
                    ).length;
                    return (
                      <div
                        key={worker.id}
                        className="p-4 rounded-md bg-[#F8F9FF] dark:bg-[#102034] border border-[#C4C6CF]/40 dark:border-[#44474E] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-full bg-[#00142F] dark:bg-[#0051D5] text-white font-label text-xs font-semibold flex items-center justify-center shrink-0">
                            {worker.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE] truncate">
                              {worker.name}
                            </p>
                            <p className="text-xs text-[#44474E] dark:text-[#C4C6CF] truncate">
                              {worker.specialty} · {activeJobs} active
                            </p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold shrink-0 ${
                            worker.isOnline
                              ? 'bg-[#DCFCE7] text-[#064E2B] dark:bg-[#064E2B] dark:text-[#DCFCE7]'
                              : 'bg-[#E0E2EB] text-[#44474E] dark:bg-[#26364A] dark:text-[#C4C6CF]'
                          }`}
                        >
                          {worker.isOnline ? (
                            <>
                              <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Online</span>
                            </>
                          ) : (
                            <>
                              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Offline</span>
                            </>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'categories' && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {stats.categoryDistribution.map((cat) => (
                <article
                  key={cat.category}
                  className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                      {cat.category}
                    </h2>
                    <span className="font-mono text-sm font-semibold text-[#0051D5] dark:text-[#B4C5FF] tabular-nums">
                      {cat.percentage}% share
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#EFF4FF] dark:bg-[#102034] overflow-hidden">
                    <div
                      style={{ width: `${cat.percentage}%` }}
                      className={`h-full rounded-full ${categoryColorMap[cat.category]}`}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div className="p-3 rounded bg-[#EFF4FF] dark:bg-[#102034]">
                      <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">Open</p>
                      <p className="font-headline text-xl font-bold text-[#00142F] dark:text-[#D3E4FE] tabular-nums">
                        {cat.openCount}
                      </p>
                    </div>
                    <div className="p-3 rounded bg-[#EFF4FF] dark:bg-[#102034]">
                      <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">Resolved</p>
                      <p className="font-headline text-xl font-bold text-[#0D7A43] dark:text-[#DCFCE7] tabular-nums">
                        {cat.resolvedCount}
                      </p>
                    </div>
                    <div className="p-3 rounded bg-[#EFF4FF] dark:bg-[#102034]">
                      <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">Avg SLA</p>
                      <p className="font-headline text-xl font-bold text-[#00142F] dark:text-[#D3E4FE] tabular-nums">
                        {cat.avgSlaHours}h
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat.category);
                      setActiveTab('complaints');
                    }}
                    className="self-start text-xs font-semibold text-[#0051D5] dark:text-[#B4C5FF] hover:underline"
                  >
                    Filter {cat.category} tickets
                  </button>
                </article>
              ))}
            </section>
          )}

          {activeTab === 'analytics' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <article className="lg:col-span-7 bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                      Live Operations AI Insights
                    </h2>
                    <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                      Analyzes live campus complaints and online staff capacity.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={insightsLoading}
                    onClick={handleRunInsights}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#0051D5] text-white hover:bg-[#316BF3] disabled:opacity-50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{insightsLoading ? 'Analyzing...' : 'Generate AI Insights'}</span>
                  </button>
                </div>

                {insightsError && (
                  <div className="p-3 rounded bg-[#FFDAD6] text-[#93000A] text-sm font-medium">
                    {insightsError}
                  </div>
                )}

                {insights ? (
                  <div className="flex flex-col gap-4">
                    <div className="p-4 rounded-md bg-[#EFF4FF] dark:bg-[#102034]">
                      <p className="text-xs font-semibold text-[#0051D5] dark:text-[#B4C5FF] mb-1">
                        Executive Summary
                      </p>
                      <p className="text-sm text-[#0B1C30] dark:text-[#D3E4FE]">
                        {insights.executiveSummary}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-md bg-[#FEF3C7] text-[#78350F] dark:bg-[#402100] dark:text-[#F2BC8B]">
                        <p className="text-xs font-semibold mb-1">Building Hotspot Alert</p>
                        <p className="text-sm">{insights.hotspotAlert}</p>
                      </div>
                      <div className="p-4 rounded-md bg-[#DCFCE7] text-[#064E2B] dark:bg-[#064E2B] dark:text-[#DCFCE7]">
                        <p className="text-xs font-semibold mb-1">Dispatch Recommendation</p>
                        <p className="text-sm">{insights.dispatchRecommendation}</p>
                      </div>
                    </div>
                    {insights.slaRiskItems.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-2">
                          SLA Risk Watchlist
                        </p>
                        <ul className="list-disc list-inside text-sm text-[#0B1C30] dark:text-[#D3E4FE] flex flex-col gap-1">
                          {insights.slaRiskItems.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 rounded-md bg-[#EFF4FF]/60 dark:bg-[#102034] text-center">
                    <p className="text-sm text-[#44474E] dark:text-[#C4C6CF]">
                      Click Generate AI Insights to run live triage analysis on the current complaint queue.
                    </p>
                  </div>
                )}
              </article>

              <article className="lg:col-span-5 bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-col gap-4">
                <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                  AI Triage Classifier
                </h2>
                <form onSubmit={handleTestTriage} className="flex flex-col gap-3">
                  <input
                    type="text"
                    value={triageTitle}
                    onChange={(e) => setTriageTitle(e.target.value)}
                    placeholder="Issue summary (e.g., Burst pipe in Lab 204)"
                    className="rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3 py-2 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                    required
                  />
                  <input
                    type="text"
                    value={triageBuilding}
                    onChange={(e) => setTriageBuilding(e.target.value)}
                    placeholder="Building"
                    className="rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3 py-2 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                  />
                  <textarea
                    rows={3}
                    value={triageDesc}
                    onChange={(e) => setTriageDesc(e.target.value)}
                    placeholder="Describe symptoms and safety impact..."
                    className="rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3 py-2 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                    required
                  />
                  <button
                    type="submit"
                    disabled={triageLoading}
                    className="px-4 py-2 rounded bg-[#00142F] dark:bg-[#0051D5] text-white hover:bg-[#0F294A] text-xs font-semibold transition-colors"
                  >
                    {triageLoading ? 'Classifying...' : 'Run AI Triage'}
                  </button>
                </form>

                {triageError && (
                  <p className="text-xs text-[#BA1A1A] dark:text-[#FFB4AB] font-medium">
                    {triageError}
                  </p>
                )}

                {triageResult && (
                  <div className="p-4 rounded bg-[#EFF4FF] dark:bg-[#102034] flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                        {triageResult.category}
                      </span>
                      <PriorityTag priority={triageResult.priority} />
                    </div>
                    <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                      {triageResult.suggestedAction}
                    </p>
                    <p className="font-mono text-xs text-[#0051D5] dark:text-[#B4C5FF] tabular-nums">
                      Est. Resolution: {triageResult.estimatedResolutionHours}h
                    </p>
                  </div>
                )}
              </article>
            </section>
          )}

          {activeTab === 'reports' && (
            <section className="flex flex-col gap-6">
              <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Weekly SLA &amp; Resolution Summary (Dec 5 – Dec 11)
                  </h2>
                  <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    Export complete ticket logs in CSV format for campus facilities review.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#0051D5] text-white hover:bg-[#316BF3] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Download CSV</span>
                </button>
              </div>

              <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#C4C6CF]/60 dark:border-[#44474E] bg-[#EFF4FF]/60 dark:bg-[#102034]">
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                        Day
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                        Date
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] text-right">
                        Submitted
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] text-right">
                        Resolved
                      </th>
                      <th className="px-5 py-3.5 font-label text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] text-right">
                        Resolution Rate
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C4C6CF]/40 dark:divide-[#44474E]/60">
                    {stats.weeklyStats.map((row) => {
                      const rate = Math.round((row.resolved / row.submitted) * 100);
                      return (
                        <tr key={row.day}>
                          <td className="px-5 py-3.5 text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                            {row.day}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs text-[#44474E] dark:text-[#C4C6CF]">
                            {row.dateLabel}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-sm text-right tabular-nums">
                            {row.submitted}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-sm text-right text-[#0D7A43] dark:text-[#DCFCE7] tabular-nums">
                            {row.resolved}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-sm text-right tabular-nums">
                            {rate}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'settings' && (
            <section className="max-w-2xl flex flex-col gap-6">
              <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-title text-base font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Interface Theme
                  </h2>
                  <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    Switch between Light Surface and Deep Navy Dark Mode.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded border border-[#C4C6CF] dark:border-[#44474E] text-xs font-semibold text-[#00142F] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#102034] transition-colors whitespace-nowrap"
                >
                  {theme === 'light' ? (
                    <>
                      <Moon className="w-4 h-4" />
                      <span>Enable Dark Mode</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-4 h-4" />
                      <span>Enable Light Mode</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-title text-base font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Reset Campus Operations Data
                  </h2>
                  <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    Restore the baseline complaint queue, worker roster, and notification history.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={async () => {
                    setResetting(true);
                    await onResetDatabase();
                    setResetting(false);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#FFDAD6] text-[#93000A] hover:bg-[#FFB4AB] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{resetting ? 'Resetting...' : 'Reset Data'}</span>
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
