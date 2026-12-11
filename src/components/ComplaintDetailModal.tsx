import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  UserCheck,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import type { Complaint, ComplaintStatus, UserRole, Worker } from '../types/campus';
import { PriorityTag, StatusTag } from './StatusBadge';

interface ComplaintDetailModalProps {
  complaint: Complaint;
  workers: Worker[];
  role: UserRole;
  onClose: () => void;
  onAssignWorker: (complaintId: string, workerId: string) => Promise<void>;
  onUpdateStatus: (
    complaintId: string,
    status: ComplaintStatus,
    note?: string
  ) => Promise<void>;
}

export function ComplaintDetailModal({
  complaint,
  workers,
  role,
  onClose,
  onAssignWorker,
  onUpdateStatus,
}: ComplaintDetailModalProps) {
  const onlineWorkers = workers.filter((w) => w.isOnline);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(
    complaint.assignedWorkerId || onlineWorkers[0]?.id || ''
  );
  const [resolutionNote, setResolutionNote] = useState<string>(
    complaint.resolutionNote || ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAssign = async () => {
    if (!selectedWorkerId) {
      setError('Select an online technician before assigning.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onAssignWorker(complaint.id, selectedWorkerId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assign worker.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (nextStatus: ComplaintStatus) => {
    setSubmitting(true);
    setError(null);
    try {
      await onUpdateStatus(complaint.id, nextStatus, resolutionNote);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#00142F]/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complaint-modal-title"
    >
      <div className="bg-white dark:bg-[#0B1C30] border border-[#C4C6CF]/60 dark:border-[#44474E] rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <header className="px-6 py-4 border-b border-[#C4C6CF]/60 dark:border-[#44474E] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono text-xs font-medium text-[#0051D5] dark:text-[#B4C5FF] tabular-nums">
                {complaint.id}
              </span>
              <span className="text-[#74777F]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                {complaint.category}
              </span>
              <PriorityTag priority={complaint.priority} />
              <StatusTag status={complaint.status} />
            </div>
            <h2
              id="complaint-modal-title"
              className="font-headline text-xl font-semibold text-[#00142F] dark:text-[#D3E4FE]"
            >
              {complaint.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close complaint details"
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-[#C4C6CF] dark:border-[#44474E] text-[#44474E] dark:text-[#C4C6CF] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-6 overflow-y-auto flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-md bg-[#EFF4FF] dark:bg-[#102034] border border-[#C4C6CF]/40 dark:border-[#44474E]">
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-[#0051D5] dark:text-[#B4C5FF] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                  Building &amp; Location
                </p>
                <p className="text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE]">
                  {complaint.building} · {complaint.locationDetail}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#0051D5] dark:text-[#B4C6CF] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                  Reported By
                </p>
                <p className="text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE]">
                  {complaint.reporterName}
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE] mb-1.5">
              Issue Description
            </h3>
            <p className="text-sm text-[#44474E] dark:text-[#C4C6CF] leading-relaxed">
              {complaint.description}
            </p>
            {complaint.aiTriageNote && (
              <p className="mt-2 text-xs text-[#0051D5] dark:text-[#B4C5FF] font-medium">
                AI Triage Note: {complaint.aiTriageNote}
              </p>
            )}
          </div>

          {error && (
            <div className="p-3 rounded bg-[#FFDAD6] text-[#93000A] text-sm font-medium">
              {error}
            </div>
          )}

          {role === 'admin' && complaint.status !== 'Resolved' && (
            <div className="p-4 rounded-md border border-[#C4C6CF]/60 dark:border-[#44474E] bg-[#F8F9FF] dark:bg-[#031427] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                  Select Online Worker for Dispatch
                </h3>
                <span className="font-mono text-xs text-[#0D7A43] dark:text-[#DCFCE7] tabular-nums">
                  {onlineWorkers.length} online
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {workers.map((worker) => {
                  const selected = selectedWorkerId === worker.id;
                  return (
                    <button
                      key={worker.id}
                      type="button"
                      disabled={!worker.isOnline}
                      onClick={() => setSelectedWorkerId(worker.id)}
                      className={`p-3 rounded border text-left transition-colors flex items-center justify-between gap-2 ${
                        !worker.isOnline
                          ? 'opacity-50 cursor-not-allowed bg-[#F8F9FF] dark:bg-[#102034] border-[#C4C6CF]/40 dark:border-[#44474E]'
                          : selected
                            ? 'bg-[#EFF4FF] dark:bg-[#1B2B3F] border-[#0051D5] ring-1 ring-[#0051D5]'
                            : 'bg-white dark:bg-[#0B1C30] border-[#C4C6CF]/60 dark:border-[#44474E] hover:bg-[#EFF4FF] dark:hover:bg-[#102034]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE] truncate">
                          {worker.name}
                        </p>
                        <p className="text-xs text-[#44474E] dark:text-[#C4C6CF] truncate">
                          {worker.specialty}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                          worker.isOnline
                            ? 'text-[#0D7A43] dark:text-[#DCFCE7]'
                            : 'text-[#74777F]'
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
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  disabled={submitting || !selectedWorkerId || onlineWorkers.length === 0}
                  onClick={handleAssign}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#0051D5] text-white hover:bg-[#316BF3] disabled:opacity-50 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <UserCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Assigning...' : 'Assign & Notify Worker'}</span>
                </button>
              </div>
            </div>
          )}

          {(role === 'worker' || role === 'admin') && complaint.status !== 'Resolved' && (
            <div className="p-4 rounded-md border border-[#C4C6CF]/60 dark:border-[#44474E] flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                Field Status &amp; Resolution Update
              </h3>
              <textarea
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                rows={2}
                placeholder="Add diagnostic notes or repair summary (visible on Student Tracking)..."
                className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-white dark:bg-[#031427] px-3 py-2 text-sm text-[#0B1C30] dark:text-[#D3E4FE] focus:outline-none focus:ring-2 focus:ring-[#0051D5]"
              />
              <div className="flex flex-wrap items-center justify-end gap-3">
                {complaint.status !== 'In Progress' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleStatusChange('In Progress')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded border border-[#0051D5] text-[#0051D5] dark:text-[#B4C5FF] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Wrench className="w-4 h-4" aria-hidden="true" />
                    <span>Mark In Progress</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleStatusChange('Resolved')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#0D7A43] text-white hover:bg-[#064E2B] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Mark Resolved</span>
                </button>
              </div>
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE] mb-3">
              Activity Timeline
            </h3>
            <ol className="flex flex-col gap-3">
              {complaint.timeline.map((item, idx) => (
                <li
                  key={`${item.timestamp}-${idx}`}
                  className="flex items-start gap-3 pb-3 border-b border-[#C4C6CF]/30 dark:border-[#44474E]/50 last:border-b-0 last:pb-0"
                >
                  <Clock
                    className="w-4 h-4 text-[#0051D5] dark:text-[#B4C5FF] mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                        {item.status} · {item.actor}
                      </span>
                      <span className="font-mono text-xs text-[#44474E] dark:text-[#C4C6CF] tabular-nums">
                        {new Date(item.timestamp).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-[#44474E] dark:text-[#C4C6CF] mt-0.5">
                      {item.note}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
