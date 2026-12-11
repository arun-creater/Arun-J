import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  AiInsightsResult,
  AiTriageResult,
  CampusStatePayload,
  CategoryStat,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  DashboardStats,
  NotificationItem,
  WeeklyDayStat,
  Worker,
} from './src/types/campus.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, '.campus-db.json');

interface PersistedDatabase {
  nextTicketNumber: number;
  complaints: Complaint[];
  workers: Worker[];
  notifications: NotificationItem[];
}

function createSeedDatabase(): PersistedDatabase {
  const workers: Worker[] = [
    {
      id: 'w-rohan',
      name: 'Rohan Kulkarni',
      initials: 'RK',
      specialty: 'Plumbing',
      shift: 'Day Shift (08:00 – 17:00)',
      isOnline: true,
      completedThisWeek: 14,
    },
    {
      id: 'w-meera',
      name: 'Meera Nair',
      initials: 'MN',
      specialty: 'IT & Classroom AV',
      shift: 'Day Shift (08:00 – 17:00)',
      isOnline: true,
      completedThisWeek: 11,
    },
    {
      id: 'w-vikram',
      name: 'Vikram Singh',
      initials: 'VS',
      specialty: 'Electrical & Lighting',
      shift: 'Day Shift (09:00 – 18:00)',
      isOnline: true,
      completedThisWeek: 9,
    },
    {
      id: 'w-ananya',
      name: 'Ananya Deshmukh',
      initials: 'AD',
      specialty: 'HVAC & Ventilation',
      shift: 'Swing Shift (12:00 – 21:00)',
      isOnline: false,
      completedThisWeek: 8,
    },
  ];

  const complaints: Complaint[] = [
    {
      id: '#CPD-2026-418',
      title: 'Water Leakage — Science Block 2F',
      building: 'Science Block',
      locationDetail: '2nd Floor Chemistry Lab Corridor',
      category: 'Plumbing',
      priority: 'High',
      status: 'In Progress',
      description:
        'Overhead chilled water pipe joint leaking near Lab 204 entrance, causing floor pooling near electrical conduit.',
      reporterName: 'Aarav Sharma',
      reporterId: 'student-aarav',
      assignedWorkerId: 'w-rohan',
      assignedWorkerName: 'Rohan Kulkarni',
      createdAt: '2026-12-11T08:15:00Z',
      updatedAt: '2026-12-11T09:05:00Z',
      aiTriageNote: 'Critical water proximity to lab outlets; dispatch plumbing specialist immediately.',
      timeline: [
        {
          status: 'Awaiting Triage',
          actor: 'Aarav Sharma (Student)',
          note: 'Reported overhead pipe leakage on Science Block 2F.',
          timestamp: '2026-12-11T08:15:00Z',
        },
        {
          status: 'Assigned',
          actor: 'Dr. Elena Vance (Admin)',
          note: 'Assigned to Rohan Kulkarni (Plumbing Specialist).',
          timestamp: '2026-12-11T08:28:00Z',
        },
        {
          status: 'In Progress',
          actor: 'Rohan Kulkarni (Worker)',
          note: 'Isolation valve shut off; replacing corroded compression coupling.',
          timestamp: '2026-12-11T09:05:00Z',
        },
      ],
    },
    {
      id: '#CPD-2026-417',
      title: 'Emergency Exit Sign Outage — Engineering Wing',
      building: 'Engineering Wing',
      locationDetail: 'Ground Floor North Stairwell',
      category: 'Electrical & Lighting',
      priority: 'High',
      status: 'Awaiting Triage',
      description:
        'Illuminated exit sign and adjacent stairwell emergency ballast are completely dark after morning power fluctuation.',
      reporterName: 'Priya Menon',
      reporterId: 'student-priya',
      assignedWorkerId: null,
      assignedWorkerName: null,
      createdAt: '2026-12-11T09:12:00Z',
      updatedAt: '2026-12-11T09:12:00Z',
      aiTriageNote: 'Safety compliance priority; assign online electrical technician.',
      timeline: [
        {
          status: 'Awaiting Triage',
          actor: 'Priya Menon (Student)',
          note: 'Submitted critical safety lighting issue in Engineering Wing.',
          timestamp: '2026-12-11T09:12:00Z',
        },
      ],
    },
    {
      id: '#CPD-2026-416',
      title: 'Chiller Duct Condensation — Science Block 3F',
      building: 'Science Block',
      locationDetail: '3rd Floor Seminar Room 302',
      category: 'HVAC & Ventilation',
      priority: 'Medium',
      status: 'Awaiting Triage',
      description:
        'Supply air grille dripping condensation onto front row desks; room humidity noticeably elevated.',
      reporterName: 'Aarav Sharma',
      reporterId: 'student-aarav',
      assignedWorkerId: null,
      assignedWorkerName: null,
      createdAt: '2026-12-11T08:50:00Z',
      updatedAt: '2026-12-11T08:50:00Z',
      timeline: [
        {
          status: 'Awaiting Triage',
          actor: 'Aarav Sharma (Student)',
          note: 'Reported HVAC condensation drip in Seminar Room 302.',
          timestamp: '2026-12-11T08:50:00Z',
        },
      ],
    },
    {
      id: '#CPD-2026-415',
      title: 'Projector Flickering — Lecture Hall A',
      building: 'Lecture Hall A',
      locationDetail: 'Main Auditorium Podium',
      category: 'IT & Classroom AV',
      priority: 'Medium',
      status: 'Assigned',
      description:
        'Laser projector loses HDMI sync every 4 minutes during 1080p presentation playback; wireless mic receiver intermittent.',
      reporterName: 'Aarav Sharma',
      reporterId: 'student-aarav',
      assignedWorkerId: 'w-meera',
      assignedWorkerName: 'Meera Nair',
      createdAt: '2026-12-11T07:40:00Z',
      updatedAt: '2026-12-11T08:10:00Z',
      timeline: [
        {
          status: 'Awaiting Triage',
          actor: 'Aarav Sharma (Student)',
          note: 'Reported projector HDMI sync drop in Lecture Hall A.',
          timestamp: '2026-12-11T07:40:00Z',
        },
        {
          status: 'Assigned',
          actor: 'Dr. Elena Vance (Admin)',
          note: 'Assigned to Meera Nair (IT & Classroom AV).',
          timestamp: '2026-12-11T08:10:00Z',
        },
      ],
    },
    {
      id: '#CPD-2026-414',
      title: 'LED Corridor Lighting Flicker — Engineering Wing',
      building: 'Engineering Wing',
      locationDetail: '2nd Floor Robotics Corridor',
      category: 'Electrical & Lighting',
      priority: 'Low',
      status: 'Assigned',
      description:
        'Three overhead linear LED fixtures strobe continuously near Robotics Lab 210.',
      reporterName: 'Kabir Verma',
      reporterId: 'student-kabir',
      assignedWorkerId: 'w-vikram',
      assignedWorkerName: 'Vikram Singh',
      createdAt: '2026-12-10T16:20:00Z',
      updatedAt: '2026-12-10T17:05:00Z',
      timeline: [
        {
          status: 'Awaiting Triage',
          actor: 'Kabir Verma (Student)',
          note: 'Reported flickering LED bay lights in Robotics Corridor.',
          timestamp: '2026-12-10T16:20:00Z',
        },
        {
          status: 'Assigned',
          actor: 'Dr. Elena Vance (Admin)',
          note: 'Assigned to Vikram Singh (Electrical & Lighting).',
          timestamp: '2026-12-10T17:05:00Z',
        },
      ],
    },
    {
      id: '#CPD-2026-413',
      title: 'Restroom Flush Valve Stuck — Science Block',
      building: 'Science Block',
      locationDetail: '1st Floor West Restroom',
      category: 'Plumbing',
      priority: 'High',
      status: 'Assigned',
      description:
        'Commercial flushometer valve stuck open, continuous water flow and high floor noise.',
      reporterName: 'Sneha Rao',
      reporterId: 'student-sneha',
      assignedWorkerId: 'w-rohan',
      assignedWorkerName: 'Rohan Kulkarni',
      createdAt: '2026-12-10T15:10:00Z',
      updatedAt: '2026-12-10T15:40:00Z',
      timeline: [
        {
          status: 'Awaiting Triage',
          actor: 'Sneha Rao (Student)',
          note: 'Reported continuously running restroom valve.',
          timestamp: '2026-12-10T15:10:00Z',
        },
        {
          status: 'Assigned',
          actor: 'Dr. Elena Vance (Admin)',
          note: 'Assigned to Rohan Kulkarni.',
          timestamp: '2026-12-10T15:40:00Z',
        },
      ],
    },
    {
      id: '#CPD-2026-412',
      title: 'Podium Audio Feedback Hum — Lecture Hall A',
      building: 'Lecture Hall A',
      locationDetail: 'Row 1 AV Rack',
      category: 'IT & Classroom AV',
      priority: 'Low',
      status: 'Resolved',
      description:
        '60Hz ground-loop hum on lectern gooseneck microphone channel.',
      reporterName: 'Aarav Sharma',
      reporterId: 'student-aarav',
      assignedWorkerId: 'w-meera',
      assignedWorkerName: 'Meera Nair',
      createdAt: '2026-12-09T11:20:00Z',
      updatedAt: '2026-12-09T14:45:00Z',
      resolutionNote: 'Replaced balanced XLR jumper and engaged ground lift on DSP rack input.',
      timeline: [
        {
          status: 'Awaiting Triage',
          actor: 'Aarav Sharma (Student)',
          note: 'Submitted podium microphone hum report.',
          timestamp: '2026-12-09T11:20:00Z',
        },
        {
          status: 'Assigned',
          actor: 'Dr. Elena Vance (Admin)',
          note: 'Assigned to Meera Nair.',
          timestamp: '2026-12-09T11:35:00Z',
        },
        {
          status: 'In Progress',
          actor: 'Meera Nair (Worker)',
          note: 'Inspecting DSP rack XLR shielding.',
          timestamp: '2026-12-09T13:10:00Z',
        },
        {
          status: 'Resolved',
          actor: 'Meera Nair (Worker)',
          note: 'Replaced balanced XLR jumper and engaged ground lift on DSP rack input.',
          timestamp: '2026-12-09T14:45:00Z',
        },
      ],
    },
    {
      id: '#CPD-2026-411',
      title: 'Exhaust Fan Bearing Noise — Engineering Wing',
      building: 'Engineering Wing',
      locationDetail: 'Basement Machining Workshop',
      category: 'HVAC & Ventilation',
      priority: 'Medium',
      status: 'Resolved',
      description:
        'Loud metallic rattle from ventilation exhaust blower during lab hours.',
      reporterName: 'Kabir Verma',
      reporterId: 'student-kabir',
      assignedWorkerId: 'w-ananya',
      assignedWorkerName: 'Ananya Deshmukh',
      createdAt: '2026-12-08T10:05:00Z',
      updatedAt: '2026-12-08T16:30:00Z',
      resolutionNote: 'Tightened motor mount bolts and lubricated blower shaft bearings.',
      timeline: [
        {
          status: 'Awaiting Triage',
          actor: 'Kabir Verma (Student)',
          note: 'Submitted exhaust blower noise complaint.',
          timestamp: '2026-12-08T10:05:00Z',
        },
        {
          status: 'Assigned',
          actor: 'Dr. Elena Vance (Admin)',
          note: 'Assigned to Ananya Deshmukh.',
          timestamp: '2026-12-08T10:30:00Z',
        },
        {
          status: 'Resolved',
          actor: 'Ananya Deshmukh (Worker)',
          note: 'Tightened motor mount bolts and lubricated blower shaft bearings.',
          timestamp: '2026-12-08T16:30:00Z',
        },
      ],
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      recipientRole: 'worker',
      recipientId: 'w-meera',
      title: 'New Ticket Assigned',
      message: '#CPD-2026-415 Projector Flickering — Lecture Hall A assigned to you.',
      complaintId: '#CPD-2026-415',
      read: false,
      createdAt: '2026-12-11T08:10:00Z',
    },
    {
      id: 'notif-2',
      recipientRole: 'admin',
      title: 'Critical Issue Reported',
      message: '#CPD-2026-417 Emergency Exit Sign Outage — Engineering Wing awaits triage.',
      complaintId: '#CPD-2026-417',
      read: false,
      createdAt: '2026-12-11T09:12:00Z',
    },
  ];

  return {
    nextTicketNumber: 419,
    complaints,
    workers,
    notifications,
  };
}

function loadDatabase(): PersistedDatabase {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as PersistedDatabase;
      if (parsed && Array.isArray(parsed.complaints) && Array.isArray(parsed.workers)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed if file is corrupt
  }
  const seeded = createSeedDatabase();
  saveDatabase(seeded);
  return seeded;
}

function saveDatabase(db: PersistedDatabase): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only edge cases
  }
}

let db: PersistedDatabase = loadDatabase();

// Baseline historical archive counts so initial state matches the Admin Dashboard design metrics
// while every live create/assign/resolve action dynamically updates all KPIs and charts.
const ARCHIVE_BASELINE = {
  total: 410, // + 8 initial complaints = 418
  assigned: 15, // + 4 assigned/in-progress initial = 19
  awaitingTriage: 16, // + 2 awaiting triage initial = 18
  criticalOpen: 3, // + 3 high priority open initial = 6
  resolved: 373, // + 2 resolved initial = 375
  categories: {
    Plumbing: { open: 10, resolved: 129 },
    'Electrical & Lighting': { open: 8, resolved: 98 },
    'IT & Classroom AV': { open: 7, resolved: 83 },
    'HVAC & Ventilation': { open: 6, resolved: 63 },
  } as Record<ComplaintCategory, { open: number; resolved: number }>,
  priorities: {
    High: 55,
    Medium: 198,
    Low: 157,
  },
  buildings: {
    'Science Block': { open: 13, note: 'Plumbing hotspot (2F)' },
    'Engineering Wing': { open: 9, note: 'LED corridor lighting' },
    'Lecture Hall A': { open: 6, note: 'AV projector & audio' },
  } as Record<string, { open: number; note: string }>,
};

function computeDashboardStats(complaints: Complaint[]): DashboardStats {
  const openComplaints = complaints.filter((c) => c.status !== 'Resolved');
  const assignedLive = complaints.filter(
    (c) => c.status === 'Assigned' || c.status === 'In Progress'
  ).length;
  const awaitingLive = complaints.filter((c) => c.status === 'Awaiting Triage').length;
  const criticalLive = openComplaints.filter((c) => c.priority === 'High').length;
  const resolvedLive = complaints.filter((c) => c.status === 'Resolved').length;

  const totalComplaints = ARCHIVE_BASELINE.total + complaints.length;
  const assignedCount = ARCHIVE_BASELINE.assigned + assignedLive;
  const awaitingTriageCount = ARCHIVE_BASELINE.awaitingTriage + awaitingLive;
  const pendingComplaints = assignedCount + awaitingTriageCount;
  const criticalIssues = ARCHIVE_BASELINE.criticalOpen + criticalLive;
  const resolvedComplaints = ARCHIVE_BASELINE.resolved + resolvedLive;
  const slaCompliancePct = Number(((resolvedComplaints / totalComplaints) * 100).toFixed(1));

  const categoryKeys: ComplaintCategory[] = [
    'Plumbing',
    'Electrical & Lighting',
    'IT & Classroom AV',
    'HVAC & Ventilation',
  ];

  const slaHoursByCategory: Record<ComplaintCategory, number> = {
    Plumbing: 4.2,
    'Electrical & Lighting': 3.6,
    'IT & Classroom AV': 2.8,
    'HVAC & Ventilation': 5.4,
  };

  const categoryTotals = categoryKeys.map((cat) => {
    const liveCat = complaints.filter((c) => c.category === cat);
    const open = ARCHIVE_BASELINE.categories[cat].open + liveCat.filter((c) => c.status !== 'Resolved').length;
    const resolved = ARCHIVE_BASELINE.categories[cat].resolved + liveCat.filter((c) => c.status === 'Resolved').length;
    return { cat, open, resolved, total: open + resolved };
  });

  const sumCategoryTotals = categoryTotals.reduce((acc, item) => acc + item.total, 0) || 1;
  const categoryDistribution: CategoryStat[] = categoryTotals.map((item) => ({
    category: item.cat,
    percentage: Math.round((item.total / sumCategoryTotals) * 100),
    openCount: item.open,
    resolvedCount: item.resolved,
    avgSlaHours: slaHoursByCategory[item.cat],
  }));

  const highCount = ARCHIVE_BASELINE.priorities.High + complaints.filter((c) => c.priority === 'High').length;
  const mediumCount = ARCHIVE_BASELINE.priorities.Medium + complaints.filter((c) => c.priority === 'Medium').length;
  const lowCount = ARCHIVE_BASELINE.priorities.Low + complaints.filter((c) => c.priority === 'Low').length;
  const prioritySum = highCount + mediumCount + lowCount || 1;

  const highPct = Math.round((highCount / prioritySum) * 100);
  const mediumPct = Math.round((mediumCount / prioritySum) * 100);
  const lowPct = Math.max(0, 100 - highPct - mediumPct);

  const liveExtraToday = Math.max(0, complaints.length - 8);
  const liveResolvedToday = Math.max(0, resolvedLive - 2);

  const weeklyStats: WeeklyDayStat[] = [
    { day: 'Mon', dateLabel: 'Dec 5', submitted: 48, resolved: 44 },
    { day: 'Tue', dateLabel: 'Dec 6', submitted: 64, resolved: 59 },
    { day: 'Wed', dateLabel: 'Dec 7', submitted: 82, resolved: 76 },
    { day: 'Thu', dateLabel: 'Dec 8', submitted: 56, resolved: 53 },
    { day: 'Fri', dateLabel: 'Dec 9', submitted: 72 + liveExtraToday, resolved: 68 + liveResolvedToday },
    { day: 'Sat', dateLabel: 'Dec 10', submitted: 31, resolved: 29 },
    { day: 'Sun', dateLabel: 'Dec 11', submitted: 24, resolved: 22 },
  ];

  const hotspotBuildings = ['Science Block', 'Engineering Wing', 'Lecture Hall A'];
  const buildingHotspots = hotspotBuildings.map((b) => {
    const liveOpen = openComplaints.filter((c) => c.building === b).length;
    return {
      building: b,
      openCount: ARCHIVE_BASELINE.buildings[b].open + liveOpen,
      note: ARCHIVE_BASELINE.buildings[b].note,
    };
  });

  // Also include any newly introduced building with open tickets if > 0 and replace none of the primary 3 unless needed
  return {
    totalComplaints,
    pendingComplaints,
    assignedCount,
    awaitingTriageCount,
    criticalIssues,
    resolvedComplaints,
    slaCompliancePct,
    weeklyStats,
    categoryDistribution,
    priorityDistribution: { highPct, mediumPct, lowPct },
    buildingHotspots,
  };
}

function getStatePayload(): CampusStatePayload {
  return {
    complaints: db.complaints,
    workers: db.workers,
    notifications: db.notifications,
    stats: computeDashboardStats(db.complaints),
  };
}

// SSE clients
const sseClients = new Set<express.Response>();

function broadcastState(eventType: string, extra?: Record<string, unknown>): void {
  const payload = JSON.stringify({
    type: eventType,
    state: getStatePayload(),
    ...extra,
  });
  for (const client of sseClients) {
    client.write(`event: ${eventType}\ndata: ${payload}\n\n`);
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/state', (_req, res) => {
    res.json(getStatePayload());
  });

  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    sseClients.add(res);
    res.write(`event: connected\ndata: ${JSON.stringify({ state: getStatePayload() })}\n\n`);

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  app.post('/api/complaints', (req, res) => {
    const body = req.body as {
      title?: string;
      building?: string;
      locationDetail?: string;
      category?: ComplaintCategory;
      priority?: ComplaintPriority;
      description?: string;
      reporterName?: string;
      reporterId?: string;
      aiTriageNote?: string;
    };

    if (!body.title?.trim() || !body.building?.trim() || !body.description?.trim()) {
      res.status(400).json({ error: 'Title, building, and description are required.' });
      return;
    }

    const now = new Date().toISOString();
    const ticketId = `#CPD-2026-${db.nextTicketNumber}`;
    db.nextTicketNumber += 1;

    const reporterName = body.reporterName?.trim() || 'Aarav Sharma';
    const reporterId = body.reporterId?.trim() || 'student-aarav';

    const complaint: Complaint = {
      id: ticketId,
      title: `${body.title.trim()} — ${body.building.trim()}`,
      building: body.building.trim(),
      locationDetail: body.locationDetail?.trim() || 'Main Floor',
      category: body.category || 'Plumbing',
      priority: body.priority || 'Medium',
      status: 'Awaiting Triage',
      description: body.description.trim(),
      reporterName,
      reporterId,
      assignedWorkerId: null,
      assignedWorkerName: null,
      createdAt: now,
      updatedAt: now,
      aiTriageNote: body.aiTriageNote,
      timeline: [
        {
          status: 'Awaiting Triage',
          actor: `${reporterName} (Student)`,
          note: `Submitted issue in ${body.building.trim()} (${body.locationDetail?.trim() || 'Main Floor'}).`,
          timestamp: now,
        },
      ],
    };

    db.complaints.unshift(complaint);

    const notification: NotificationItem = {
      id: `notif-${Date.now()}`,
      recipientRole: 'admin',
      title: 'New Complaint Submitted',
      message: `${ticketId} (${complaint.priority}) reported at ${complaint.building} by ${reporterName}.`,
      complaintId: ticketId,
      read: false,
      createdAt: now,
    };
    db.notifications.unshift(notification);
    saveDatabase(db);
    broadcastState('complaint_created', { complaint, notification });
    res.status(201).json({ complaint, state: getStatePayload() });
  });

  app.patch('/api/complaints/:id/assign', (req, res) => {
    const id = decodeURIComponent(req.params.id);
    const { workerId, actorName } = req.body as { workerId?: string; actorName?: string };

    const complaint = db.complaints.find((c) => c.id === id);
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const worker = db.workers.find((w) => w.id === workerId);
    if (!worker) {
      res.status(404).json({ error: 'Selected worker not found.' });
      return;
    }

    if (!worker.isOnline) {
      res.status(409).json({
        error: `${worker.name} is currently Offline. Select an Online worker for dispatch.`,
      });
      return;
    }

    const now = new Date().toISOString();
    complaint.assignedWorkerId = worker.id;
    complaint.assignedWorkerName = worker.name;
    complaint.status = 'Assigned';
    complaint.updatedAt = now;
    complaint.timeline.push({
      status: 'Assigned',
      actor: `${actorName || 'Dr. Elena Vance'} (Admin)`,
      note: `Dispatched to online specialist ${worker.name} (${worker.specialty}).`,
      timestamp: now,
    });

    const workerNotif: NotificationItem = {
      id: `notif-${Date.now()}-w`,
      recipientRole: 'worker',
      recipientId: worker.id,
      title: 'Real-Time Dispatch Assignment',
      message: `${complaint.id}: ${complaint.title} assigned to you (${complaint.priority} priority).`,
      complaintId: complaint.id,
      read: false,
      createdAt: now,
    };

    const studentNotif: NotificationItem = {
      id: `notif-${Date.now()}-s`,
      recipientRole: 'student',
      recipientId: complaint.reporterId,
      title: 'Technician Assigned',
      message: `${worker.name} has been assigned to your ticket ${complaint.id}.`,
      complaintId: complaint.id,
      read: false,
      createdAt: now,
    };

    db.notifications.unshift(workerNotif, studentNotif);
    saveDatabase(db);
    broadcastState('complaint_assigned', { complaint, notification: workerNotif });
    res.json({ complaint, state: getStatePayload() });
  });

  app.patch('/api/complaints/:id/status', (req, res) => {
    const id = decodeURIComponent(req.params.id);
    const { status, note, actorName } = req.body as {
      status?: ComplaintStatus;
      note?: string;
      actorName?: string;
    };

    const complaint = db.complaints.find((c) => c.id === id);
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    if (!status || !['Awaiting Triage', 'Assigned', 'In Progress', 'Resolved'].includes(status)) {
      res.status(400).json({ error: 'Invalid complaint status.' });
      return;
    }

    const now = new Date().toISOString();
    const wasResolved = complaint.status === 'Resolved';
    complaint.status = status;
    complaint.updatedAt = now;
    if (status === 'Resolved' && note?.trim()) {
      complaint.resolutionNote = note.trim();
    }

    complaint.timeline.push({
      status,
      actor: actorName || complaint.assignedWorkerName || 'Campus Staff',
      note:
        note?.trim() ||
        (status === 'In Progress'
          ? 'Technician on-site inspecting and repairing issue.'
          : status === 'Resolved'
            ? 'Campus problem fixed and verified operational.'
            : `Status changed to ${status}.`),
      timestamp: now,
    });

    if (status === 'Resolved' && !wasResolved && complaint.assignedWorkerId) {
      const worker = db.workers.find((w) => w.id === complaint.assignedWorkerId);
      if (worker) {
        worker.completedThisWeek += 1;
      }
    }

    const studentNotif: NotificationItem = {
      id: `notif-${Date.now()}-st`,
      recipientRole: 'student',
      recipientId: complaint.reporterId,
      title: status === 'Resolved' ? 'Issue Resolved' : 'Ticket Status Updated',
      message: `${complaint.id} is now ${status}${note?.trim() ? `: ${note.trim()}` : '.'}`,
      complaintId: complaint.id,
      read: false,
      createdAt: now,
    };

    const adminNotif: NotificationItem = {
      id: `notif-${Date.now()}-ad`,
      recipientRole: 'admin',
      title: `Worker Update: ${status}`,
      message: `${complaint.assignedWorkerName || 'Staff'} marked ${complaint.id} as ${status}.`,
      complaintId: complaint.id,
      read: false,
      createdAt: now,
    };

    db.notifications.unshift(studentNotif, adminNotif);
    saveDatabase(db);
    broadcastState('status_updated', { complaint, notification: studentNotif });
    res.json({ complaint, state: getStatePayload() });
  });

  app.patch('/api/workers/:id/online', (req, res) => {
    const worker = db.workers.find((w) => w.id === req.params.id);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found.' });
      return;
    }

    const { isOnline } = req.body as { isOnline?: boolean };
    worker.isOnline = typeof isOnline === 'boolean' ? isOnline : !worker.isOnline;

    const adminNotif: NotificationItem = {
      id: `notif-${Date.now()}-on`,
      recipientRole: 'admin',
      title: worker.isOnline ? 'Worker Went Online' : 'Worker Went Offline',
      message: `${worker.name} (${worker.specialty}) is now ${worker.isOnline ? 'Online and available for dispatch' : 'Offline'}.`,
      complaintId: '',
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(adminNotif);
    saveDatabase(db);
    broadcastState('worker_status_changed', { worker });
    res.json({ worker, state: getStatePayload() });
  });

  app.patch('/api/notifications/read', (req, res) => {
    const { role, recipientId } = req.body as { role?: string; recipientId?: string };
    db.notifications = db.notifications.map((n) => {
      if (n.recipientRole === role && (!recipientId || !n.recipientId || n.recipientId === recipientId)) {
        return { ...n, read: true };
      }
      return n;
    });
    saveDatabase(db);
    broadcastState('notifications_read');
    res.json({ state: getStatePayload() });
  });

  app.post('/api/reset', (_req, res) => {
    db = createSeedDatabase();
    saveDatabase(db);
    broadcastState('database_reset');
    res.json({ state: getStatePayload() });
  });

  app.post('/api/ai/triage', async (req, res) => {
    const { title, building, description } = req.body as {
      title?: string;
      building?: string;
      description?: string;
    };

    if (!description?.trim() && !title?.trim()) {
      res.status(400).json({ error: 'Provide an issue title or description for AI triage.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets. Select category and priority manually or configure GEMINI_API_KEY.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Classify this campus maintenance complaint:
Title: ${title || 'Not specified'}
Building: ${building || 'Not specified'}
Description: ${description || 'Not specified'}

Pick one category from: Plumbing, Electrical & Lighting, IT & Classroom AV, HVAC & Ventilation.
Pick one priority from: High, Medium, Low.`,
        config: {
          systemInstruction:
            'You are a campus facilities triage specialist. Classify maintenance tickets accurately and concisely.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                enum: [
                  'Plumbing',
                  'Electrical & Lighting',
                  'IT & Classroom AV',
                  'HVAC & Ventilation',
                ],
              },
              priority: {
                type: Type.STRING,
                enum: ['High', 'Medium', 'Low'],
              },
              suggestedAction: {
                type: Type.STRING,
                description: 'Concise 1-sentence dispatch recommendation.',
              },
              estimatedResolutionHours: {
                type: Type.NUMBER,
              },
            },
            required: ['category', 'priority', 'suggestedAction', 'estimatedResolutionHours'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as AiTriageResult;
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini triage failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/insights', async (_req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets. Configure GEMINI_API_KEY to run AI operational insights.',
      });
      return;
    }

    try {
      const stats = computeDashboardStats(db.complaints);
      const openTickets = db.complaints
        .filter((c) => c.status !== 'Resolved')
        .map((c) => `${c.id} [${c.priority}] (${c.category}) ${c.title} — ${c.status}`);
      const onlineWorkers = db.workers
        .filter((w) => w.isOnline)
        .map((w) => `${w.name} (${w.specialty})`);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze these live campus facilities metrics and open tickets:
Total: ${stats.totalComplaints}, Pending: ${stats.pendingComplaints}, Critical: ${stats.criticalIssues}, SLA: ${stats.slaCompliancePct}%.
Online workers: ${onlineWorkers.join(', ') || 'None'}.
Open tickets:\n${openTickets.join('\n')}`,
        config: {
          systemInstruction:
            'You are a campus maintenance operations analyst. Give crisp, actionable insights grounded strictly in the provided data.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              hotspotAlert: { type: Type.STRING },
              dispatchRecommendation: { type: Type.STRING },
              slaRiskItems: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'executiveSummary',
              'hotspotAlert',
              'dispatchRecommendation',
              'slaRiskItems',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as AiInsightsResult;
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI analytics generation failed.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Campus Problem Detective running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
