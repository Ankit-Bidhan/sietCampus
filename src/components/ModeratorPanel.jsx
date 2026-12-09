import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Eye,
  ShieldCheck,
  RefreshCw,
  UserCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { getBranchLabel } from '../utils/academicUtils';
import ContributorDashboard from './ContributorDashboard';

export default function ModeratorPanel({
  moderator,
  requests,
  approvedContributors,
  submissions,
  pyqUploadAudits = [],
  loading,
  onApproveRequest,
  onRejectRequest,
  onRevokeContributor,
  onApproveSubmission,
  onRejectSubmission,
  onPreview,
  onRefresh,
}) {
  const isAdmin = moderator?.role === 'admin';
  const [activeSubTab, setActiveSubTab] = useState('requests');
  const [passwordsByReq, setPasswordsByReq] = useState({});
  const [selectedContributor, setSelectedContributor] = useState(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
              {isAdmin ? 'Admin Approval Console' : 'Moderator Console'} · {moderator.name}
            </h2>
            <p className="text-xs text-slate-500">
              {isAdmin
                ? 'Approve student contributor requests, manage contributors, and upload official Syllabus PDFs.'
                : 'Manage approved PYQ uploads and pending submissions.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {isAdmin && (
          <>
            <button
              type="button"
              onClick={() => setActiveSubTab('requests')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeSubTab === 'requests'
                  ? 'bg-[#1b2a6b] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Contributor Requests ({requests.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('audit')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeSubTab === 'audit'
                  ? 'bg-[#1b2a6b] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Uploader Audit ({pyqUploadAudits.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('contributors')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeSubTab === 'contributors'
                  ? 'bg-[#1b2a6b] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Approved Contributors ({approvedContributors.length})</span>
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setActiveSubTab('submissions')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeSubTab === 'submissions' || !isAdmin
              ? 'bg-[#1b2a6b] text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <span>Pending PYQ Queue ({submissions.length})</span>
        </button>
      </div>

      {isAdmin && activeSubTab === 'contributor-profile' && selectedContributor && (
        <ContributorDashboard
          contributor={selectedContributor}
          audits={pyqUploadAudits.filter((audit) =>
            audit.uploaderEmail === selectedContributor.email?.toLowerCase()
            && (!selectedContributor.uid || audit.uploaderUid === selectedContributor.uid)
          )}
          loading={loading}
          isAdminView
          onBack={() => { setSelectedContributor(null); setActiveSubTab('contributors'); }}
        />
      )}

      {/* Contributor Requests */}
      {isAdmin && activeSubTab === 'requests' && (
        requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-display text-sm font-bold text-slate-700">
              No pending contributor requests
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Students who apply from the Contribute tab appear here with their Email, Roll No., Branch, and Year.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-slate-900">
                      {req.name}
                    </span>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                      {req.currentYear}
                    </span>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                      {getBranchLabel(req.branch)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    Roll No: <strong>{req.rollNo}</strong> · Email: <strong>{req.email}</strong>
                  </div>
                  {req.note && (
                    <div className="text-xs text-slate-500">Note: {req.note}</div>
                  )}
                </div>

                <div className="flex flex-col gap-2 sm:items-end">
                  <input
                    type="text"
                    value={passwordsByReq[req.id] || ''}
                    onChange={(e) =>
                      setPasswordsByReq((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Set password (default: login123)"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-[#1b2a6b] sm:w-64"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onApproveRequest(req, passwordsByReq[req.id] || '')}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 sm:flex-initial"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Contributor
                    </button>
                    <button
                      type="button"
                      onClick={() => onRejectRequest(req.id)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Approved Contributors */}
      {isAdmin && activeSubTab === 'contributors' && (
        approvedContributors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
            No approved student contributors yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {approvedContributors.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => { setSelectedContributor(c); setActiveSubTab('contributor-profile'); }}
                    className="font-display text-left text-sm font-bold text-[#1b2a6b] underline-offset-2 hover:underline"
                    title={`View ${c.name}'s contributor dashboard`}
                  >{c.name}</button>
                  <div className="text-xs text-slate-500">
                    Roll: {c.rollNo} · {getBranchLabel(c.branch)} · {c.currentYear} · {c.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRevokeContributor(c.email)}
                  className="inline-flex w-fit items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Revoke Access
                </button>
              </div>
            ))}
          </div>
        )
      )}

      {/* Private uploader audit: rendered only in the Admin console. */}
      {isAdmin && activeSubTab === 'audit' && (
        pyqUploadAudits.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-display text-sm font-bold text-slate-700">No uploader audit records yet</p>
            <p className="mt-1 text-xs text-slate-500">New PYQ uploads will appear here with their verified Firebase identity.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="text-xs font-semibold text-slate-700">Private identity records · Admin only</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Emails and Firebase UIDs are never displayed in the public PYQ library.</p>
            </div>
            <div className="divide-y divide-slate-100">
              {pyqUploadAudits.map((audit) => (
                <div key={audit.id} className="space-y-1.5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{audit.displayName || 'Unknown display name'}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      audit.status === 'rejected'
                        ? 'bg-rose-100 text-rose-700'
                        : audit.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                    }`}>{audit.status || 'unknown'}</span>
                  </div>
                  <div className="break-all text-xs text-slate-700">
                    <strong>Verified email:</strong> {audit.uploaderEmail || 'Unavailable'}
                  </div>
                  <div className="break-all text-[11px] text-slate-500">
                    <strong>Firebase UID:</strong> {audit.uploaderUid || 'Unavailable'}
                  </div>
                  <div className="text-xs text-slate-600">
                    {audit.subject || 'PYQ'} · Sem {audit.sem ?? '—'} · {audit.year ?? '—'} · {getBranchLabel(audit.branch)}
                  </div>
                  <div className="break-all text-[10px] text-slate-400">
                    Audit ID: {audit.id} {audit.pyqId ? `· Published PYQ: ${audit.pyqId}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {/* Pending Submissions */}
      {(activeSubTab === 'submissions' || !isAdmin) && (
        submissions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-display text-sm font-bold text-slate-700">
              No pending PYQ submissions in queue
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    Sem {sub.sem} · {getBranchLabel(sub.branch)} · {sub.year}
                  </div>
                  <div className="mt-0.5 font-display text-sm font-bold text-slate-900">
                    {sub.subject}
                  </div>
                  <div className="text-xs text-slate-500">
                    Submitted by {sub.uploadedBy || 'SIET Student'}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreview(sub)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => onApproveSubmission(sub)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectSubmission(sub)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
