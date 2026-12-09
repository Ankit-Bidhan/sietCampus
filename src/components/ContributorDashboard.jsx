import { useMemo } from 'react';
import { ArrowLeft, FileText, Mail, GraduationCap, Hash, BookOpen, Clock3, CheckCircle2, XCircle, Hourglass, Trash2 } from 'lucide-react';
import { getBranchLabel } from '../utils/academicUtils';

function statusStyle(status) {
  if (status === 'approved' || status === 'published') return 'bg-emerald-100 text-emerald-800';
  if (status === 'rejected') return 'bg-rose-100 text-rose-700';
  if (status === 'deleted') return 'bg-slate-200 text-slate-700';
  return 'bg-amber-100 text-amber-800';
}

function StatusIcon({ status }) {
  if (status === 'approved' || status === 'published') return <CheckCircle2 className="h-3.5 w-3.5" />;
  if (status === 'rejected') return <XCircle className="h-3.5 w-3.5" />;
  if (status === 'deleted') return <Trash2 className="h-3.5 w-3.5" />;
  return <Hourglass className="h-3.5 w-3.5" />;
}

export default function ContributorDashboard({ contributor, audits = [], loading = false, isAdminView = false, onBack }) {
  const history = useMemo(
    () => [...audits].sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0;
      const bTime = b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    }),
    [audits],
  );

  if (!contributor) return null;

  const publishedCount = history.filter((item) => ['approved', 'published'].includes(item.status)).length;
  const pendingCount = history.filter((item) => item.status === 'pending').length;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1b2a6b]/10 text-[#1b2a6b]">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{isAdminView ? 'Contributor profile · Admin view' : 'My contributor dashboard'}</p>
            <h2 className="font-display text-xl font-bold text-slate-900">{contributor.name || 'Contributor'}</h2>
            <p className="text-xs text-slate-500">CampusConnect contributor account</p>
          </div>
        </div>
        {isAdminView && onBack && (
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to contributors
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-slate-500"><Mail className="h-4 w-4" /> Registered email</div>
          <p className="mt-2 break-all text-sm font-semibold text-slate-900">{contributor.email || '—'}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-slate-500"><Hash className="h-4 w-4" /> Roll number</div>
          <p className="mt-2 text-sm font-semibold text-slate-900">{contributor.rollNo || '—'}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-slate-500"><GraduationCap className="h-4 w-4" /> Branch & year</div>
          <p className="mt-2 text-sm font-semibold text-slate-900">{getBranchLabel(contributor.branch)} · {contributor.currentYear || '—'}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-slate-500"><FileText className="h-4 w-4" /> Upload summary</div>
          <p className="mt-2 text-sm font-semibold text-slate-900">{history.length} total · {publishedCount} published</p>
          <p className="mt-1 text-[11px] text-slate-500">{pendingCount} awaiting review</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-4 py-3">
          <h3 className="font-display text-sm font-bold text-slate-900">PYQ upload history</h3>
          <p className="mt-0.5 text-xs text-slate-500">Includes pending, published, rejected and deleted submissions.</p>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading upload history…</div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">No PYQ uploads yet</p>
            <p className="mt-1 text-xs text-slate-500">Your submitted papers will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {history.map((item) => (
              <div key={item.id} className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{item.subject || 'PYQ paper'}</p>
                  <p className="mt-1 text-xs text-slate-500">Sem {item.sem ?? '—'} · {getBranchLabel(item.branch)} · {item.year ?? '—'}</p>
                  <p className="mt-1 text-[11px] text-slate-400">Record ID: {item.pyqId || item.submissionId || item.id}</p>
                </div>
                <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusStyle(item.status)}`}>
                  <StatusIcon status={item.status} /> {item.status || 'unknown'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      {isAdminView && (
        <p className="text-[11px] text-slate-500">Verified uploader email and UID are available in the Admin-only Uploader Audit. This profile view does not expose Firebase UID.</p>
      )}
    </section>
  );
}
