import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  UserCheck,
  Wrench,
} from 'lucide-react';
import type { ComplaintPriority, ComplaintStatus } from '../types/campus';

export function PriorityTag({ priority }: { priority: ComplaintPriority }) {
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#FFDAD6] text-[#93000A] dark:bg-[#93000A] dark:text-[#FFDAD6] font-label text-xs font-semibold whitespace-nowrap shrink-0">
        <AlertOctagon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>High</span>
      </span>
    );
  }
  if (priority === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#FEF3C7] text-[#78350F] dark:bg-[#402100] dark:text-[#F2BC8B] font-label text-xs font-semibold whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Medium</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#DCFCE7] text-[#064E2B] dark:bg-[#064E2B] dark:text-[#DCFCE7] font-label text-xs font-semibold whitespace-nowrap shrink-0">
      <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Low</span>
    </span>
  );
}

export function StatusTag({ status }: { status: ComplaintStatus }) {
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#DBE1FF] text-[#002A78] dark:bg-[#002A78] dark:text-[#DBE1FF] font-label text-xs font-semibold whitespace-nowrap shrink-0">
        <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>In Progress</span>
      </span>
    );
  }
  if (status === 'Assigned') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#FEF3C7] text-[#78350F] dark:bg-[#402100] dark:text-[#F2BC8B] font-label text-xs font-semibold whitespace-nowrap shrink-0">
        <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Assigned</span>
      </span>
    );
  }
  if (status === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#DCFCE7] text-[#064E2B] dark:bg-[#064E2B] dark:text-[#DCFCE7] font-label text-xs font-semibold whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Resolved</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#EFF4FF] text-[#00142F] dark:bg-[#1B2B3F] dark:text-[#D3E4FE] font-label text-xs font-semibold whitespace-nowrap shrink-0">
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Awaiting Triage</span>
    </span>
  );
}
