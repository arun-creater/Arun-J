import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AiTriageResult,
  CampusStatePayload,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  UserSession,
} from '../types/campus';
import { PriorityTag, StatusTag } from './StatusBadge';

interface StudentPortalProps {
  session: UserSession;
  state: CampusStatePayload;
  onCreateComplaint: (payload: {
    title: string;
    building: string;
    locationDetail: string;
    category: ComplaintCategory;
    priority: ComplaintPriority;
    description: string;
    reporterName: string;
    reporterId: string;
    aiTriageNote?: string;
  }) => Promise<void>;
  onSelectComplaint: (complaint: Complaint) => void;
  onMarkNotificationsRead: () => Promise<void>;
  onSwitchRole: (role: 'admin' | 'worker') => void;
  onLogout: () => void;
}

export function StudentPortal({
  session,
  state,
  onCreateComplaint,
  onSelectComplaint,
  onMarkNotificationsRead,
  onSwitchRole,
  onLogout,
}: StudentPortalProps) {
  const [activeTab, setActiveTab] = useState<'tracking' | 'report'>('tracking');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showAllCampus, setShowAllCampus] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [building, setBuilding] = useState('Science Block');
  const [locationDetail, setLocationDetail] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('Plumbing');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [description, setDescription] = useState('');
  const [aiTriageNote, setAiTriageNote] = useState<string | undefined>(undefined);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const studentNotifications = state.notifications.filter(
    (n) => n.recipientRole === 'student' && (!n.recipientId || n.recipientId === session.userId)
  );
  const unreadCount = studentNotifications.filter((n) => !n.read).length;

  const visibleComplaints = useMemo(() => {
    if (showAllCampus) return state.complaints;
    const mine = state.complaints.filter(
      (c) => c.reporterId === session.userId || c.reporterName === session.name
    );
    return mine.length > 0 ? mine : state.complaints;
  }, [state.complaints, showAllCampus, session.userId, session.name]);

  const handleAiClassify = async () => {
    if (!title.trim() && !description.trim()) {
      setAiError('Enter a short issue title or description first.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, building, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI classification unavailable.');
      }
      const triage = data as AiTriageResult;
      setCategory(triage.category);
      setPriority(triage.priority);
      setAiTriageNote(triage.suggestedAction);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI classification failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitSuccess(null);
    try {
      await onCreateComplaint({
        title,
        building,
        locationDetail: locationDetail.trim() || 'Main Floor',
        category,
        priority,
        description,
        reporterName: session.name,
        reporterId: session.userId,
        aiTriageNote,
      });
      setTitle('');
      setLocationDetail('');
      setDescription('');
      setAiTriageNote(undefined);
      setSubmitSuccess('Your complaint has been logged and sent to the Admin Console.');
      setActiveTab('tracking');
    } finally {
      setSubmitting(false);
    }
  };

  const stepIndex = (status: Complaint['status']): number => {
    if (status === 'Awaiting Triage') return 1;
    if (status === 'Assigned') return 2;
    if (status === 'In Progress') return 3;
    return 4;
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
                  Student Portal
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

          <nav aria-label="Student Sidebar" className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('tracking');
                setSidebarOpen(false);
              }}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded text-left transition-colors whitespace-nowrap ${
                activeTab === 'tracking'
                  ? 'bg-[#0051D5] text-white'
                  : 'text-[#D5E3FF] hover:bg-[#0F294A] hover:text-white'
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span className="font-label text-sm font-semibold">Student Tracking</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('report');
                setSidebarOpen(false);
              }}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded text-left transition-colors whitespace-nowrap ${
                activeTab === 'report'
                  ? 'bg-[#0051D5] text-white'
                  : 'text-[#D5E3FF] hover:bg-[#0F294A] hover:text-white'
              }`}
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span className="font-label text-sm font-semibold">Report Issue</span>
            </button>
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
                onClick={() => onSwitchRole('admin')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0F294A] text-[#D5E3FF] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchRole('worker')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0F294A] text-[#D5E3FF] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Worker</span>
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
                {activeTab === 'report' ? 'Report Campus Issue' : 'Live Issue Tracking'}
              </h1>
              <p className="font-body text-xs text-[#44474E] dark:text-[#C4C6CF]">
                {activeTab === 'report'
                  ? 'Submit maintenance complaints directly to campus operations.'
                  : 'Follow real-time technician assignment and repair progress.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void onMarkNotificationsRead()}
                className="inline-flex items-center gap-2 px-3 py-2 rounded bg-[#EFF4FF] dark:bg-[#102034] text-[#0051D5] dark:text-[#B4C5FF] text-xs font-semibold"
              >
                <Bell className="w-4 h-4" />
                <span>{unreadCount} new update{unreadCount > 1 ? 's' : ''}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'report' ? 'tracking' : 'report')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#0051D5] text-white hover:bg-[#316BF3] text-sm font-semibold transition-colors shadow-sm whitespace-nowrap"
            >
              {activeTab === 'report' ? (
                <>
                  <ClipboardList className="w-4 h-4" />
                  <span>View Tracking</span>
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4" />
                  <span>Report Issue</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto flex flex-col gap-6">
          {submitSuccess && (
            <div className="p-4 rounded-md bg-[#DCFCE7] text-[#064E2B] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{submitSuccess}</span>
              </div>
              <button
                type="button"
                onClick={() => setSubmitSuccess(null)}
                className="text-xs font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'report' ? (
            <section className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 lg:p-8 shadow-sm max-w-3xl">
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#C4C6CF]/40 dark:border-[#44474E]">
                  <h2 className="font-title text-lg font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                    Complaint Details
                  </h2>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleAiClassify}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-[#0051D5] text-[#0051D5] dark:text-[#B4C5FF] hover:bg-[#EFF4FF] dark:hover:bg-[#102034] text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{aiLoading ? 'Classifying...' : 'Auto-Classify with AI'}</span>
                  </button>
                </div>

                {aiError && (
                  <p className="text-xs text-[#BA1A1A] dark:text-[#FFB4AB] font-medium">
                    {aiError}
                  </p>
                )}

                {aiTriageNote && (
                  <div className="p-3 rounded bg-[#EFF4FF] dark:bg-[#102034] text-xs text-[#0051D5] dark:text-[#B4C5FF] font-medium">
                    AI Triage Suggestion: {aiTriageNote}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
                    Issue Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Broken drinking fountain valve or AC not cooling"
                    className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3.5 py-2.5 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
                      Campus Building
                    </label>
                    <select
                      value={building}
                      onChange={(e) => setBuilding(e.target.value)}
                      className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3.5 py-2.5 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                    >
                      <option value="Science Block">Science Block</option>
                      <option value="Engineering Wing">Engineering Wing</option>
                      <option value="Lecture Hall A">Lecture Hall A</option>
                      <option value="Central Library">Central Library</option>
                      <option value="Student Hostel B">Student Hostel B</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
                      Floor / Room Number
                    </label>
                    <input
                      type="text"
                      value={locationDetail}
                      onChange={(e) => setLocationDetail(e.target.value)}
                      placeholder="e.g., 2nd Floor Lab 204"
                      className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3.5 py-2.5 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                      className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3.5 py-2.5 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                    >
                      <option value="Plumbing">Plumbing</option>
                      <option value="Electrical & Lighting">Electrical &amp; Lighting</option>
                      <option value="IT & Classroom AV">IT &amp; Classroom AV</option>
                      <option value="HVAC & Ventilation">HVAC &amp; Ventilation</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
                      Urgency / Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                      className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3.5 py-2.5 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High / Safety Critical</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
                    Detailed Description
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what happened, safety hazards, or equipment affected..."
                    className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] px-3.5 py-2.5 text-sm text-[#0B1C30] dark:text-[#D3E4FE]"
                    required
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded bg-[#0051D5] text-white hover:bg-[#316BF3] disabled:opacity-50 text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    {submitting ? 'Submitting...' : 'Submit Complaint'}
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-headline text-xl font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                  {showAllCampus ? 'All Campus Complaints' : `Reported by ${session.name}`}
                </h2>
                <div className="flex items-center gap-1 p-1 bg-[#EFF4FF] dark:bg-[#102034] rounded-md">
                  <button
                    type="button"
                    onClick={() => setShowAllCampus(false)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      !showAllCampus
                        ? 'bg-white dark:bg-[#0B1C30] text-[#00142F] dark:text-[#D3E4FE] shadow-sm'
                        : 'text-[#44474E] dark:text-[#C4C6CF]'
                    }`}
                  >
                    My Tickets
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAllCampus(true)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      showAllCampus
                        ? 'bg-white dark:bg-[#0B1C30] text-[#00142F] dark:text-[#D3E4FE] shadow-sm'
                        : 'text-[#44474E] dark:text-[#C4C6CF]'
                    }`}
                  >
                    All Campus
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {visibleComplaints.map((c) => {
                  const stage = stepIndex(c.status);
                  return (
                    <article
                      key={c.id}
                      onClick={() => onSelectComplaint(c)}
                      className="bg-white dark:bg-[#0B1C30] rounded-lg border border-[#C4C6CF]/60 dark:border-[#44474E] p-6 shadow-sm hover:border-[#0051D5] transition-colors cursor-pointer flex flex-col gap-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="font-mono text-xs font-medium text-[#0051D5] dark:text-[#B4C5FF] tabular-nums">
                              {c.id}
                            </span>
                            <span className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                              · {c.category} · {c.locationDetail}
                            </span>
                          </div>
                          <h3 className="font-title text-base font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                            {c.title}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <PriorityTag priority={c.priority} />
                          <StatusTag status={c.status} />
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 pt-1">
                        {(['Submitted', 'Assigned', 'In Progress', 'Resolved'] as const).map(
                          (label, idx) => {
                            const reached = stage >= idx + 1;
                            return (
                              <div key={label} className="flex flex-col gap-1.5">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    reached
                                      ? idx === 3 && c.status === 'Resolved'
                                        ? 'bg-[#0D7A43]'
                                        : 'bg-[#0051D5]'
                                      : 'bg-[#EFF4FF] dark:bg-[#102034]'
                                  }`}
                                />
                                <span
                                  className={`text-[11px] font-semibold ${
                                    reached
                                      ? 'text-[#00142F] dark:text-[#D3E4FE]'
                                      : 'text-[#74777F]'
                                  }`}
                                >
                                  {label}
                                </span>
                              </div>
                            );
                          }
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#44474E] dark:text-[#C4C6CF] pt-2 border-t border-[#C4C6CF]/30 dark:border-[#44474E]">
                        <span>
                          Assigned Technician:{' '}
                          <strong className="text-[#00142F] dark:text-[#D3E4FE]">
                            {c.assignedWorkerName || 'Pending Admin Triage'}
                          </strong>
                        </span>
                        {c.resolutionNote && (
                          <span className="text-[#0D7A43] dark:text-[#DCFCE7] font-medium">
                            Resolution: {c.resolutionNote}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
