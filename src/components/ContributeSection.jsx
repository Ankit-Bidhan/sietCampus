import { useMemo, useState } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Copy,
  Check,
  Sparkles,
  Grid,
  UserPlus,
  Lock,
  LogIn,
} from 'lucide-react';
import {
  BRANCHES,
  EXAM_YEARS,
  PAPER_TAGS,
  SEMESTERS,
  getEffectiveBranch,
} from '../utils/academicUtils';
import { getSyllabusSubjects } from '../data/syllabusSubjects';
import {
  submitContributorRequest,
  submitResourceToFirestore,
  submitPyqSubmission,
  uploadPdfToCloudinary,
} from '../lib/firebase';

const CURRENT_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

export default function ContributeSection({
  pyqs,
  moderator,
  prefill,
  onSubmitted,
  onRequestSubmitted,
  onOpenAuth,
}) {
  const isAdmin = moderator?.role === 'admin';
  const canUploadPyq =
    moderator &&
    (moderator.role === 'admin' || moderator.role === 'contributor');

  // Upload form state (for approved contributors / teachers / admin)
  const [resourceType, setResourceType] = useState(
    isAdmin && prefill?.resourceType === 'syllabus' ? 'syllabus' : 'pyq',
  );
  const [subject, setSubject] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [sem, setSem] = useState(prefill?.sem || '3');
  const [branch, setBranch] = useState(prefill?.branch || 'CSE');
  const [year, setYear] = useState('2026');
  const [paperTag, setPaperTag] = useState('Regular');
  const [uploadedBy, setUploadedBy] = useState(moderator?.name || '');
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [uploadResult, setUploadResult] = useState(null);

  // Contributor Access Request state (for guests / regular students)
  const [reqName, setReqName] = useState(moderator?.name || '');
  const [reqEmail, setReqEmail] = useState(moderator?.email || '');
  const [reqRoll, setReqRoll] = useState(moderator?.rollNo || '');
  const [reqBranch, setReqBranch] = useState(moderator?.branch || 'CSE');
  const [reqYear, setReqYear] = useState('2nd Year');
  const [reqNote, setReqNote] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqError, setReqError] = useState('');
  const [reqResult, setReqResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const isCommonSem = Number(sem) <= 2;
  const syllabusSubjects = getSyllabusSubjects(sem, branch);

  const topContributors = useMemo(() => {
    const counts = new Map();
    for (const p of pyqs) {
      const name = (p.uploadedBy || 'Team Project').trim();
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [pyqs]);

  const coverage = useMemo(() => {
    const grid = {};
    for (const s of SEMESTERS) {
      grid[s] = {};
      if (s <= 2) {
        grid[s].COMMON = pyqs.filter((p) => Number(p.sem) === s).length;
      } else {
        for (const b of BRANCHES) {
          grid[s][b.value] = pyqs.filter(
            (p) => Number(p.sem) === s && getEffectiveBranch(p) === b.value,
          ).length;
        }
      }
    }
    return grid;
  }, [pyqs]);

  const validateAndSetFile = (candidate) => {
    setUploadError('');
    if (!candidate) return;
    if (candidate.type !== 'application/pdf' && !candidate.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Only PDF files (.pdf) are allowed.');
      return;
    }
    const maxSizeBytes = isAdmin && resourceType === 'syllabus' ? 5 * 1024 * 1024 : 1 * 1024 * 1024;
    const maxSizeLabel = isAdmin && resourceType === 'syllabus' ? '5 MB' : '1 MB';
    if (candidate.size > maxSizeBytes) {
      setUploadError(`File size must not exceed ${maxSizeLabel}.`);
      setFile(null);
      return;
    }
    setFile(candidate);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadError('');
    setUploadResult(null);

    if (isAdmin && resourceType === 'syllabus' && !file) {
      setUploadError('Please select or drop a PDF file.');
      return;
    }
    if (!(isAdmin && resourceType === 'syllabus') && !subject.trim()) {
      setUploadError(syllabusSubjects.length ? 'Please select a subject from the list.' : 'Please enter the Subject Name.');
      return;
    }
    if (!isCommonSem && !branch) {
      setUploadError('Please select a Branch for Semesters 3–8.');
      return;
    }
    if (!file) {
      setUploadError('Please select or drop a PDF file.');
      return;
    }

    const effectiveResourceType = isAdmin ? resourceType : 'pyq';
    const contributorName = (uploadedBy || moderator?.name || 'SIET Contributor').trim();

    setUploading(true);
    setProgress(0);

    try {
      const maxSizeBytes = effectiveResourceType === 'syllabus' ? 5 * 1024 * 1024 : 1 * 1024 * 1024;
      const uploaded = await uploadPdfToCloudinary(file, setProgress, maxSizeBytes, effectiveResourceType);
      const payload = {
        subject:
          effectiveResourceType === 'syllabus'
            ? `Semester ${sem}${Number(sem) > 2 ? ` · ${branch}` : ''} Syllabus`
            : subject.trim(),
        subjectCode: effectiveResourceType === 'syllabus' ? '' : subjectCode.trim().toUpperCase(),
        sem: Number(sem),
        branch: isCommonSem ? null : branch,
        year: Number(year),
        paperTag: effectiveResourceType === 'syllabus' ? 'Official Syllabus' : paperTag,
        resourceType: effectiveResourceType,
        url: uploaded.url,
        publicId: uploaded.publicId,
        uploadedBy: contributorName,
      };

      const isContributor = moderator?.role === 'contributor';
      const savedDoc = isContributor
        ? await submitPyqSubmission(payload, { userRole: moderator.role })
        : await submitResourceToFirestore(payload, { userRole: moderator?.role || 'student' });
      const submissionMode = isContributor ? 'pending' : 'published';
      onSubmitted(savedDoc, { mode: submissionMode });
      setUploadResult({ ...savedDoc, submissionMode });
      setSubject('');
      setSubjectCode('');
      setFile(null);
    } catch (err) {
      setUploadError(err.message || 'Upload failed. Please check your permissions and connection.');
    } finally {
      setUploading(false);
    }
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setReqError('');
    setReqResult(null);

    if (!reqName.trim() || !reqEmail.trim() || !reqRoll.trim()) {
      setReqError('Full Name, Email ID, and University Roll No. are required.');
      return;
    }
    if (!reqEmail.includes('@')) {
      setReqError('Please enter a valid Email ID.');
      return;
    }

    setReqSubmitting(true);
    const payload = {
      name: reqName.trim(),
      email: reqEmail.trim().toLowerCase(),
      rollNo: reqRoll.trim(),
      branch: reqBranch,
      currentYear: reqYear,
      note: reqNote.trim(),
    };

    try {
      const savedReq = await submitContributorRequest(payload);
      onRequestSubmitted?.(savedReq, { savedToFirestore: true });
      setReqResult({ mode: 'firestore', req: savedReq });
      setReqNote('');
    } catch {
      // Fallback if Firestore rules haven't opened ContributorRequests `create` yet
      const localReq = {
        id: `local-req-${Date.now()}`,
        ...payload,
        submittedAt: new Date().toLocaleDateString('en-GB'),
      };
      onRequestSubmitted?.(localReq, { savedToFirestore: false });
      setReqResult({ mode: 'local', req: localReq });
    } finally {
      setReqSubmitting(false);
    }
  };

  const copyRequestText = async () => {
    if (!reqResult?.req) return;
    const r = reqResult.req;
    const text = `CampusConnect Contributor Request:\nName: ${r.name}\nEmail: ${r.email}\nUniversity Roll No: ${r.rollNo}\nBranch: ${r.branch}\nCurrent Year: ${r.currentYear}${r.note ? `\nNote: ${r.note}` : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: Approved Upload Form OR Contributor Access Request */}
      <div className="space-y-5 lg:col-span-7">
        {canUploadPyq ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1b2a6b] sm:text-xl">
                  {isAdmin ? 'Publish PYQ or Official Syllabus' : 'Upload a PYQ Paper'}
                </h2>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Signed in as <strong>{moderator.name}</strong> ({moderator.role}).
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approved Access
              </span>
            </div>

            {!isAdmin && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <Lock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span>
                  You can upload <strong>PYQ Papers</strong>. Official Syllabus uploads are restricted to Admin only.
                </span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="mt-5 space-y-4">
              {isAdmin && (
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setResourceType('pyq')}
                    className={`rounded-lg py-2.5 text-xs font-bold transition sm:text-sm ${
                      resourceType === 'pyq'
                        ? 'bg-[#1b2a6b] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    📄 Question Paper (PYQ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setResourceType('syllabus')}
                    className={`rounded-lg py-2.5 text-xs font-bold transition sm:text-sm ${
                      resourceType === 'syllabus'
                        ? 'bg-[#2d7a3e] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    📘 Official Syllabus (Admin)
                  </button>
                </div>
              )}

              {!(isAdmin && resourceType === 'syllabus') && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Subject Name *
                  </label>
                  {syllabusSubjects.length > 0 ? (
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b2a6b] focus:bg-white"
                    >
                      <option value="">Select subject</option>
                      {syllabusSubjects.map((name) => <option key={name} value={name}>{name}</option>)}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Subject list not added yet — enter subject name"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b2a6b] focus:bg-white"
                    />
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Subject Code
                  </label>
                  <input
                    type="text"
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    placeholder="e.g. PC-CS-301A"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm uppercase outline-none transition focus:border-[#1b2a6b] focus:bg-white"
                  />
                </div>
              </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Semester *
                  </label>
                  <select
                    value={sem}
                    onChange={(e) => { setSem(e.target.value); setSubject(''); }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-[#1b2a6b] focus:bg-white"
                  >
                    {SEMESTERS.map((s) => (
                      <option key={s} value={String(s)}>
                        Semester {s} {s <= 2 ? '(Common)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Branch {isCommonSem ? '(Common)' : '*'}
                  </label>
                  <select
                    value={isCommonSem ? '' : branch}
                    disabled={isCommonSem}
                    onChange={(e) => { setBranch(e.target.value); setSubject(''); }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-[#1b2a6b] focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isCommonSem ? (
                      <option value="">All Branches</option>
                    ) : (
                      BRANCHES.map((b) => (
                        <option key={b.value} value={b.value}>
                          {b.label}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {!(isAdmin && resourceType === 'syllabus') && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Exam Year *
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-[#1b2a6b] focus:bg-white"
                  >
                    {EXAM_YEARS.map((y) => (
                      <option key={y} value={String(y)}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(!isAdmin || resourceType === 'pyq') && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Paper Type / Tag
                    </label>
                    <select
                      value={paperTag}
                      onChange={(e) => setPaperTag(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-[#1b2a6b] focus:bg-white"
                    >
                      {PAPER_TAGS.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className={isAdmin && resourceType === 'syllabus' ? 'sm:col-span-2' : ''}>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Uploaded By
                  </label>
                  <input
                    type="text"
                    value={uploadedBy}
                    onChange={(e) => setUploadedBy(e.target.value)}
                    placeholder="Your display name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b2a6b] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  PDF File (max {isAdmin && resourceType === 'syllabus' ? '5 MB' : '1 MB'}) *
                </label>
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    validateAndSetFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
                    dragging
                      ? 'border-[#1b2a6b] bg-[#1b2a6b]/5'
                      : file
                        ? 'border-emerald-400 bg-emerald-50/50'
                        : 'border-slate-300 bg-slate-50 hover:border-[#1b2a6b]/60'
                  }`}
                >
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                  />
                  {file ? (
                    <div className="flex items-center gap-3 text-left">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900">{file.name}</div>
                        <div className="text-xs text-slate-500">
                          {(file.size / (1024 * 1024)).toFixed(2)} MB · Tap to replace
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <UploadCloud className="h-8 w-8 text-[#1b2a6b]" />
                      <div className="mt-2 text-sm font-semibold text-slate-700">
                        Tap to choose PDF or drag &amp; drop
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">PDF up to {isAdmin && resourceType === 'syllabus' ? '5 MB' : '1 MB'}</div>
                    </>
                  )}
                </label>
              </div>

              {uploading && (
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="mb-1.5 flex justify-between text-xs font-semibold text-slate-700">
                    <span>Uploading PDF to Cloudinary...</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#1b2a6b] transition-all duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {uploadError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {uploadResult && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    {uploadResult.submissionMode === 'pending' ? (
                      <>Submitted <strong>{uploadResult.subject}</strong> for Admin approval. It will appear in PYQs after approval.</>
                    ) : (
                      <>Published <strong>{uploadResult.subject}</strong> live to Firestore!</>
                    )}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b2a6b] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#14205a] disabled:opacity-60"
              >
                <UploadCloud className="h-4 w-4" />
                <span>{uploading ? 'Uploading...' : 'Upload & Publish'}</span>
              </button>
            </form>
          </div>
        ) : (
          /* Gated View: Login + Request to Become Contributor */
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#1b2a6b]/20 bg-[#1b2a6b]/5 p-4 sm:flex-row sm:items-center sm:p-5">
              <div>
                <div className="flex items-center gap-2 font-display text-sm font-bold text-[#1b2a6b] sm:text-base">
                  <Lock className="h-4 w-4" />
                  <span>Contributor Login Required to Upload</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  To keep PYQs verified and spam-free, only approved contributors can upload papers (and only Admin can upload Syllabus).
                </p>
              </div>
              {!moderator && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1b2a6b] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#14205a]"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Sign In</span>
                </button>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#9a730b]">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#1b2a6b]">
                    Request to Become a Contributor
                  </h2>
                  <p className="text-xs text-slate-500">
                    Submit your details below. Once Admin approves, you can log in and upload PYQ papers.
                  </p>
                </div>
              </div>

              <form onSubmit={handleRequestSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b2a6b] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email ID *
                    </label>
                    <input
                      type="email"
                      value={reqEmail}
                      onChange={(e) => setReqEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b2a6b] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      University Roll No. *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={reqRoll}
                      onChange={(e) => setReqRoll(e.target.value)}
                      placeholder="e.g. 2025306012"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b2a6b] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Branch *
                    </label>
                    <select
                      value={reqBranch}
                      onChange={(e) => setReqBranch(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-[#1b2a6b] focus:bg-white"
                    >
                      {BRANCHES.map((b) => (
                        <option key={b.value} value={b.value}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Current Year *
                    </label>
                    <select
                      value={reqYear}
                      onChange={(e) => setReqYear(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-[#1b2a6b] focus:bg-white"
                    >
                      {CURRENT_YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Which semesters/papers do you want to contribute? (Optional)
                  </label>
                  <input
                    type="text"
                    value={reqNote}
                    onChange={(e) => setReqNote(e.target.value)}
                    placeholder="e.g. Sem 5 CSE 2025 papers & Mechanical Sem 3"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b2a6b] focus:bg-white"
                  />
                </div>

                {reqError && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{reqError}</span>
                  </div>
                )}

                {reqResult && (
                  <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        {reqResult.mode === 'firestore' ? (
                          <>
                            <strong>Request submitted successfully!</strong> Once the Admin approves your contributor request, a password setup/reset link will be sent to your registered email address. Please check your inbox (and Spam/Junk folder) within <strong>24 hours</strong> after approval.
                          </>
                        ) : (
                          <>
                            <strong>Application prepared!</strong> Firestore rules currently block public writes to <code className="rounded bg-white/80 px-1">ContributorRequests</code>. Copy your details below and send to Admin (or enable the rule in README).
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={copyRequestText}
                      className="ml-6 inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-semibold text-emerald-800 shadow-xs hover:bg-emerald-100"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? 'Copied!' : 'Copy Request Details'}</span>
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={reqSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c9a227] px-5 py-3 text-sm font-bold text-[#14205a] shadow-sm transition hover:bg-[#f0c040] disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{reqSubmitting ? 'Submitting...' : 'Submit Contributor Request'}</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Coverage Matrix & Top Contributors */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center gap-2">
            <Grid className="h-4 w-4 text-[#1b2a6b]" />
            <h3 className="font-display text-base font-bold text-[#1b2a6b]">
              Where Papers Are Needed Most
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Live paper count across Semesters 1–8.
          </p>

          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {[1, 2].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => canUploadPyq && setSem(String(s))}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs transition hover:border-[#1b2a6b]"
                >
                  <span className="font-semibold text-slate-700">Sem {s} (Common)</span>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                    {coverage[s]?.COMMON || 0}
                  </span>
                </button>
              ))}
            </div>

            <div className="overflow-x-auto pt-1">
              <table className="w-full border-collapse text-center text-[11px]">
                <thead>
                  <tr className="text-slate-500">
                    <th className="py-1.5 text-left font-semibold">Sem</th>
                    {BRANCHES.map((b) => (
                      <th key={b.value} className="px-1 py-1.5 font-semibold">
                        {b.short}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {SEMESTERS.filter((s) => s > 2).map((s) => (
                    <tr key={s}>
                      <td className="py-1.5 text-left font-bold text-slate-700">S{s}</td>
                      {BRANCHES.map((b) => {
                        const count = coverage[s]?.[b.value] || 0;
                        return (
                          <td key={b.value} className="p-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (!canUploadPyq) return;
                                setSem(String(s));
                                setBranch(b.value);
                              }}
                              className={`w-full rounded-md py-1.5 font-bold transition ${
                                count > 0
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {count}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#c9a227]" />
            <h3 className="font-display text-base font-bold text-[#1b2a6b]">
              Top Contributors
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Verified students &amp; faculty helping SIET Nilokheri study smarter.
          </p>

          <div className="mt-3 space-y-2">
            {topContributors.map((c, idx) => (
              <div
                key={c.name}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full font-bold ${
                      idx === 0
                        ? 'bg-[#c9a227] text-[#14205a]'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-slate-800">{c.name}</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-bold text-[#1b2a6b] shadow-2xs">
                  <Sparkles className="h-3 w-3 text-[#c9a227]" />
                  {c.count} {c.count === 1 ? 'paper' : 'papers'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
