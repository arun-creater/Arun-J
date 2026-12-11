import React, { useState } from 'react';
import {
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  UserCog,
  Wrench,
} from 'lucide-react';
import type { UserRole, UserSession, Worker } from '../types/campus';

interface LoginPortalProps {
  workers: Worker[];
  onLogin: (session: UserSession) => void;
}

export function LoginPortal({ workers, onLogin }: LoginPortalProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [studentName, setStudentName] = useState('Aarav Sharma');
  const [studentRoll, setStudentRoll] = useState('23CS104');
  const [selectedWorkerId, setSelectedWorkerId] = useState(
    workers[0]?.id || 'w-rohan'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRole === 'admin') {
      onLogin({
        role: 'admin',
        userId: 'admin-elena',
        name: 'Dr. Elena Vance',
        subtitle: 'Facilities Director',
        initials: 'EV',
      });
      return;
    }

    if (selectedRole === 'student') {
      const cleanName = studentName.trim() || 'Aarav Sharma';
      const initials = cleanName
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      onLogin({
        role: 'student',
        userId: `student-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'aarav'}`,
        name: cleanName,
        subtitle: `Student · ${studentRoll.trim() || '23CS104'}`,
        initials,
      });
      return;
    }

    const worker = workers.find((w) => w.id === selectedWorkerId) || workers[0];
    onLogin({
      role: 'worker',
      userId: worker.id,
      name: worker.name,
      subtitle: `${worker.specialty} Tech`,
      initials: worker.initials,
    });
  };

  return (
    <div className="min-h-screen bg-[#F8F9FF] dark:bg-[#031427] text-[#0B1C30] dark:text-[#D3E4FE] flex flex-col justify-between">
      <header className="bg-white dark:bg-[#0B1C30] border-b border-[#C4C6CF]/60 dark:border-[#44474E] px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#0051D5] text-white">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-headline text-lg font-bold text-[#00142F] dark:text-[#D3E4FE]">
              Campus Problem Detective
            </span>
          </div>
          <span className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF] hidden sm:inline">
            Unified Campus Maintenance &amp; Operations Portal
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 lg:p-10">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <section className="lg:col-span-5 bg-[#00142F] text-white rounded-lg p-8 flex flex-col justify-between gap-8">
            <div className="flex flex-col gap-4">
              <p className="font-mono text-xs text-[#B4C5FF]">
                CAMPUS OPERATIONS WORKFLOW
              </p>
              <h1 className="font-headline text-3xl font-bold leading-tight">
                Report, Dispatch, and Resolve Campus Issues in Real Time
              </h1>
              <p className="text-sm text-[#D5E3FF] leading-relaxed">
                Select a role portal to experience the live campus maintenance pipeline across Students, Facilities Admins, and Field Technicians.
              </p>
            </div>

            <ol className="flex flex-col gap-3 text-sm text-[#D5E3FF]">
              <li className="flex items-center gap-3">
                <span className="font-mono text-xs w-6 h-6 rounded bg-[#0F294A] flex items-center justify-center text-white shrink-0">
                  01
                </span>
                <span>Student reports an issue and tracks live status</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="font-mono text-xs w-6 h-6 rounded bg-[#0F294A] flex items-center justify-center text-white shrink-0">
                  02
                </span>
                <span>Worker goes online to receive real-time dispatch</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="font-mono text-xs w-6 h-6 rounded bg-[#0F294A] flex items-center justify-center text-white shrink-0">
                  03
                </span>
                <span>Admin selects an online worker and assigns ticket</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="font-mono text-xs w-6 h-6 rounded bg-[#0F294A] flex items-center justify-center text-white shrink-0">
                  04
                </span>
                <span>Worker resolves problem and updates student tracking</span>
              </li>
            </ol>
          </section>

          <section className="lg:col-span-7 bg-white dark:bg-[#0B1C30] border border-[#C4C6CF]/60 dark:border-[#44474E] rounded-lg p-8 shadow-sm flex flex-col justify-center">
            <h2 className="font-headline text-2xl font-bold text-[#00142F] dark:text-[#D3E4FE]">
              Sign In to Workspace
            </h2>
            <p className="text-sm text-[#44474E] dark:text-[#C4C6CF] mt-1 mb-6">
              Choose your role to enter the corresponding operational console.
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedRole('admin')}
                  className={`p-4 rounded-md border text-left transition-colors flex flex-col gap-2 ${
                    selectedRole === 'admin'
                      ? 'bg-[#EFF4FF] dark:bg-[#1B2B3F] border-[#0051D5] ring-1 ring-[#0051D5]'
                      : 'bg-white dark:bg-[#031427] border-[#C4C6CF]/60 dark:border-[#44474E] hover:bg-[#EFF4FF] dark:hover:bg-[#102034]'
                  }`}
                >
                  <UserCog className="w-5 h-5 text-[#0051D5] dark:text-[#B4C5FF]" />
                  <div>
                    <p className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                      Admin
                    </p>
                    <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                      Triage &amp; dispatch
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedRole('student')}
                  className={`p-4 rounded-md border text-left transition-colors flex flex-col gap-2 ${
                    selectedRole === 'student'
                      ? 'bg-[#EFF4FF] dark:bg-[#1B2B3F] border-[#0051D5] ring-1 ring-[#0051D5]'
                      : 'bg-white dark:bg-[#031427] border-[#C4C6CF]/60 dark:border-[#44474E] hover:bg-[#EFF4FF] dark:hover:bg-[#102034]'
                  }`}
                >
                  <GraduationCap className="w-5 h-5 text-[#0051D5] dark:text-[#B4C5FF]" />
                  <div>
                    <p className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                      Student
                    </p>
                    <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                      Report &amp; track
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedRole('worker')}
                  className={`p-4 rounded-md border text-left transition-colors flex flex-col gap-2 ${
                    selectedRole === 'worker'
                      ? 'bg-[#EFF4FF] dark:bg-[#1B2B3F] border-[#0051D5] ring-1 ring-[#0051D5]'
                      : 'bg-white dark:bg-[#031427] border-[#C4C6CF]/60 dark:border-[#44474E] hover:bg-[#EFF4FF] dark:hover:bg-[#102034]'
                  }`}
                >
                  <Wrench className="w-5 h-5 text-[#0051D5] dark:text-[#B4C5FF]" />
                  <div>
                    <p className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE]">
                      Worker
                    </p>
                    <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                      Go online &amp; fix
                    </p>
                  </div>
                </button>
              </div>

              {selectedRole === 'admin' && (
                <div className="p-4 rounded-md bg-[#EFF4FF] dark:bg-[#102034] border border-[#C4C6CF]/40 dark:border-[#44474E]">
                  <p className="text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                    Administrator Profile
                  </p>
                  <p className="text-sm font-semibold text-[#00142F] dark:text-[#D3E4FE] mt-1">
                    Dr. Elena Vance · Facilities Director
                  </p>
                  <p className="text-xs text-[#44474E] dark:text-[#C4C6CF] mt-0.5">
                    Full access to Operations Overview, Queue Dispatch, Online Worker Selection, and AI Analytics.
                  </p>
                </div>
              )}

              {selectedRole === 'student' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
                      Student Name
                    </label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-white dark:bg-[#031427] px-3 py-2 text-sm text-[#0B1C30] dark:text-[#D3E4FE] focus:outline-none focus:ring-2 focus:ring-[#0051D5]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
                      Campus ID / Roll Number
                    </label>
                    <input
                      type="text"
                      value={studentRoll}
                      onChange={(e) => setStudentRoll(e.target.value)}
                      className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-white dark:bg-[#031427] px-3 py-2 text-sm font-mono text-[#0B1C30] dark:text-[#D3E4FE] focus:outline-none focus:ring-2 focus:ring-[#0051D5]"
                      required
                    />
                  </div>
                </div>
              )}

              {selectedRole === 'worker' && (
                <div>
                  <label className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
                    Select Technician Account
                  </label>
                  <select
                    value={selectedWorkerId}
                    onChange={(e) => setSelectedWorkerId(e.target.value)}
                    className="w-full rounded border border-[#C4C6CF] dark:border-[#44474E] bg-white dark:bg-[#031427] px-3 py-2.5 text-sm text-[#0B1C30] dark:text-[#D3E4FE] focus:outline-none focus:ring-2 focus:ring-[#0051D5]"
                  >
                    {workers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} — {w.specialty} ({w.isOnline ? 'Online' : 'Offline'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-[#0051D5] text-white hover:bg-[#316BF3] text-sm font-semibold transition-colors shadow-sm whitespace-nowrap shrink-0"
              >
                <span>
                  Enter{' '}
                  {selectedRole === 'admin'
                    ? 'Admin Console'
                    : selectedRole === 'student'
                      ? 'Student Portal'
                      : 'Worker Console'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
