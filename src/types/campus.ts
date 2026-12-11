export type UserRole = 'student' | 'admin' | 'worker';

export type ComplaintCategory =
  | 'Plumbing'
  | 'Electrical & Lighting'
  | 'IT & Classroom AV'
  | 'HVAC & Ventilation';

export type ComplaintPriority = 'High' | 'Medium' | 'Low';

export type ComplaintStatus =
  | 'Awaiting Triage'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved';

export interface TimelineEntry {
  status: string;
  actor: string;
  note: string;
  timestamp: string;
}

export interface Complaint {
  id: string;
  title: string;
  building: string;
  locationDetail: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  description: string;
  reporterName: string;
  reporterId: string;
  assignedWorkerId: string | null;
  assignedWorkerName: string | null;
  createdAt: string;
  updatedAt: string;
  resolutionNote?: string;
  aiTriageNote?: string;
  timeline: TimelineEntry[];
}

export interface Worker {
  id: string;
  name: string;
  initials: string;
  specialty: ComplaintCategory;
  shift: string;
  isOnline: boolean;
  completedThisWeek: number;
}

export interface NotificationItem {
  id: string;
  recipientRole: UserRole;
  recipientId?: string;
  title: string;
  message: string;
  complaintId: string;
  read: boolean;
  createdAt: string;
}

export interface WeeklyDayStat {
  day: string;
  dateLabel: string;
  submitted: number;
  resolved: number;
}

export interface CategoryStat {
  category: ComplaintCategory;
  percentage: number;
  openCount: number;
  resolvedCount: number;
  avgSlaHours: number;
}

export interface LocationHotspot {
  building: string;
  openCount: number;
  note: string;
}

export interface DashboardStats {
  totalComplaints: number;
  pendingComplaints: number;
  assignedCount: number;
  awaitingTriageCount: number;
  criticalIssues: number;
  resolvedComplaints: number;
  slaCompliancePct: number;
  weeklyStats: WeeklyDayStat[];
  categoryDistribution: CategoryStat[];
  priorityDistribution: {
    highPct: number;
    mediumPct: number;
    lowPct: number;
  };
  buildingHotspots: LocationHotspot[];
}

export interface CampusStatePayload {
  complaints: Complaint[];
  workers: Worker[];
  notifications: NotificationItem[];
  stats: DashboardStats;
}

export interface UserSession {
  role: UserRole;
  userId: string;
  name: string;
  subtitle: string;
  initials: string;
}

export interface AiTriageResult {
  category: ComplaintCategory;
  priority: ComplaintPriority;
  suggestedAction: string;
  estimatedResolutionHours: number;
}

export interface AiInsightsResult {
  executiveSummary: string;
  hotspotAlert: string;
  dispatchRecommendation: string;
  slaRiskItems: string[];
}
