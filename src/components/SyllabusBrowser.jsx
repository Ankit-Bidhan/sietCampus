import { useMemo, useState } from 'react';
import {
  Search,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileSearch,
  UploadCloud,
  Trash2,
  Lock,
} from 'lucide-react';
import { SYLLABUS_DATA } from '../data/syllabusData';
import { BRANCHES, SEMESTERS, getBranchLabel, getDownloadUrl } from '../utils/academicUtils';

export default function SyllabusBrowser({
  liveSyllabus = [],
  onPreviewPdf,
  onFindPyqsForSubject,
  onJumpToContribute,
  isAdmin,
  onDeleteSyllabus,
}) {
  const [search, setSearch] = useState('');
  const [sem, setSem] = useState('');
  const [branch, setBranch] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const isCommonSem = sem === '1' || sem === '2';
  const needsBranchSelection = Boolean(sem) && !isCommonSem && !branch;
  const selectedSemester = sem ? Number(sem) : null;

  const combinedItems = useMemo(() => {
    const uploaded = liveSyllabus.map((item) => ({
      ...item,
      isPdfUpload: true,
      code: item.subjectCode || 'PDF Upload',
      scheme: item.paperTag || 'Official Syllabus PDF',
      units: item.units || [],
    }));

    const structured = SYLLABUS_DATA.map((item) => ({
      ...item,
      isPdfUpload: false,
    }));

    return [...uploaded, ...structured];
  }, [liveSyllabus]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return combinedItems.filter((item) => {
      if (sem && String(item.sem) !== sem) return false;
      if (branch && !isCommonSem) {
        if (Number(item.sem) <= 2) return false;
        if (item.branch !== branch) return false;
      }

      if (q) {
        const hay = [
          item.subject,
          item.code,
          item.scheme,
          getBranchLabel(item.branch),
          `sem ${item.sem}`,
          ...(item.units || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [combinedItems, search, sem, branch, isCommonSem]);

  return (
    <div className="space-y-5">
      {/* Header & Official KUK Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1b2a6b] sm:text-2xl">
              SIET Nilokheri Syllabus
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Only Admin-verified SIET Nilokheri syllabus PDFs are shown here. Semesters 1–2 are common; Semester 3 onwards are branch-wise.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {isAdmin ? (
              <button
                type="button"
                onClick={() =>
                  onJumpToContribute({
                    resourceType: 'syllabus',
                    sem: sem || '3',
                    branch: branch || 'CSE',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2d7a3e] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#236230]"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                <span>Upload Official Syllabus</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
                <Lock className="h-3.5 w-3.5 text-slate-500" />
                <span>View &amp; Download Only</span>
              </span>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-12">
          <div className="relative col-span-2 lg:col-span-6">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, code (PC-CS-201A), or unit..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none transition focus:border-[#1b2a6b] focus:bg-white focus:ring-2 focus:ring-[#1b2a6b]/15"
            />
          </div>

          <div className="col-span-1 lg:col-span-3">
            <select
              value={sem}
              onChange={(e) => {
                const next = e.target.value;
                setSem(next);
                if (next === '1' || next === '2') setBranch('');
              }}
              aria-label="Filter syllabus by semester"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#1b2a6b] focus:bg-white"
            >
              <option value="">All Sems</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={String(s)}>
                  Sem {s}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-1 lg:col-span-3">
            <select
              value={branch}
              disabled={isCommonSem}
              onChange={(e) => setBranch(e.target.value)}
              aria-label="Filter syllabus by branch"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#1b2a6b] focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">{isCommonSem ? 'Common' : 'All Branches'}</option>
              {BRANCHES.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {!sem ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
          <h3 className="font-display text-lg font-bold text-[#1b2a6b]">Choose your semester</h3>
          <p className="mt-1 text-xs text-slate-500">Select a semester to view its SIET Nilokheri syllabus PDFs.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SEMESTERS.map((s) => (
              <button key={s} type="button" onClick={() => { setSem(String(s)); setBranch(''); }} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-[#1b2a6b] hover:bg-[#1b2a6b]/5">
                <BookOpen className="mb-2 h-5 w-5 text-[#1b2a6b]" />
                <span className="block text-sm font-bold text-slate-900">Semester {s}</span>
                <span className="mt-1 block text-[11px] text-slate-500">{s <= 2 ? 'Common syllabus' : 'Choose branch next'}</span>
              </button>
            ))}
          </div>
        </div>
      ) : needsBranchSelection ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#1b2a6b]">Semester {selectedSemester}: choose branch</h3>
              <p className="mt-1 text-xs text-slate-500">Semester 3 onwards has branch-wise syllabus.</p>
            </div>
            <button type="button" onClick={() => setSem('')} className="text-xs font-semibold text-[#1b2a6b] hover:underline">Change semester</button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {BRANCHES.map((b) => (
              <button key={b.value} type="button" onClick={() => setBranch(b.value)} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm font-bold text-slate-800 transition hover:border-[#1b2a6b] hover:bg-[#1b2a6b]/5">
                {b.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
      <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-bold text-slate-800">Semester {sem}{isCommonSem ? ' · Common' : ' · ' + getBranchLabel(branch)}</div>
        <button type="button" onClick={() => { setSem(''); setBranch(''); setSearch(''); }} className="text-xs font-semibold text-[#1b2a6b] hover:underline">Change semester / branch</button>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search subject or code..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-[#1b2a6b] focus:bg-white" />
          </div>
          <div className="flex items-center text-xs text-slate-500">Showing only uploaded and Admin-verified syllabus PDFs.</div>
        </div>
      </div>
      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <BookOpen className="h-6 w-6" />
          </div>
          <h3 className="font-display text-base font-bold text-slate-800">
            No syllabus entries found for this filter
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 sm:text-sm">
            {isAdmin
              ? 'Upload the verified SIET Nilokheri syllabus PDF for this semester and branch.'
              : 'The SIET Nilokheri syllabus for this semester has not been uploaded yet. Please check again later.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-emerald-600/40 hover:shadow-md sm:p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#2d7a3e]">
                      Sem {item.sem}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {getBranchLabel(item.branch)}
                    </span>
                    {item.code && (
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                        {item.code}
                      </span>
                    )}
                    {item.credits && (
                      <span className="ml-auto text-[11px] font-medium text-slate-400">
                        {item.credits} Credits
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 font-display text-base font-bold text-slate-900">
                    {item.subject}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.scheme}
                    {item.uploadedBy ? ` · Verified by ${item.uploadedBy}` : ''}
                  </p>

                  {item.units && item.units.length > 0 && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="inline-flex items-center gap-1 py-1 text-xs font-semibold text-[#1b2a6b] hover:underline"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            Hide 4-Unit Syllabus
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            View 4-Unit Syllabus ({item.units.length} Units)
                          </>
                        )}
                      </button>

                      {isExpanded && (
                        <ul className="mt-2 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                          {item.units.map((u, idx) => (
                            <li
                              key={idx}
                              className="border-b border-slate-200/70 pb-1.5 last:border-b-0 last:pb-0"
                            >
                              {u}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onFindPyqsForSubject(item.subject)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#1b2a6b]/10 hover:text-[#1b2a6b]"
                  >
                    <FileSearch className="h-3.5 w-3.5" />
                    <span>Find Matching PYQs</span>
                  </button>

                  {item.url ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPreviewPdf(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#1b2a6b] hover:text-[#1b2a6b]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                      <a
                        href={getDownloadUrl(item.url, `${item.subject}_Syllabus`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#2d7a3e] px-3 py-2 text-xs font-semibold text-white hover:bg-[#236230]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PDF</span>
                      </a>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onDeleteSyllabus(item)}
                          aria-label="Delete syllabus PDF"
                          className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400">
                      Reference Summary
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </>
      )}
    </div>
  );
}
