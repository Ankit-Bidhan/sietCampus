import { useMemo, useState } from 'react';
import {
  Search,
  Eye,
  Download,
  Bookmark,
  Trash2,
  RotateCcw,
  Layers,
  List,
  FileText,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import {
  BRANCHES,
  EXAM_YEARS,
  SEMESTERS,
  getBranchLabel,
  getDownloadUrl,
  getEffectiveBranch,
  groupPapersBySubject,
  normalizeSubjectName,
} from '../utils/academicUtils';

export default function PyqBrowser({
  pyqs,
  loading,
  error,
  savedIds,
  onToggleSave,
  onPreview,
  onJumpToContribute,
  isModerator,
  onDeletePaper,
  initialSearch = '',
  onlySaved = false,
}) {
  const [search, setSearch] = useState(initialSearch);
  const [sem, setSem] = useState('');
  const [branch, setBranch] = useState('');
  const [year, setYear] = useState('');
  const [viewMode, setViewMode] = useState('grouped'); // 'grouped' | 'list'

  const isCommonSem = sem === '1' || sem === '2';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return pyqs.filter((p) => {
      if (onlySaved && !savedIds.includes(p.id)) return false;

      if (sem && String(p.sem) !== sem) return false;
      if (year && String(p.year) !== year) return false;

      const effBranch = getEffectiveBranch(p);
      if (branch && !isCommonSem) {
        if (Number(p.sem) <= 2) return false;
        if (effBranch !== branch) return false;
      }

      if (q) {
        const hay = [
          p.subject,
          normalizeSubjectName(p.subject),
          p.subjectCode,
          p.uploadedBy,
          p.year,
          `sem ${p.sem}`,
          getBranchLabel(effBranch),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [pyqs, search, sem, branch, year, isCommonSem, onlySaved, savedIds]);

  const grouped = useMemo(() => groupPapersBySubject(filtered), [filtered]);

  const flatSorted = useMemo(() => {
    return [...filtered]
      .map((p) => ({
        ...p,
        displaySubject: normalizeSubjectName(p.subject),
        effectiveBranch: getEffectiveBranch(p),
      }))
      .sort(
        (a, b) =>
          a.displaySubject.localeCompare(b.displaySubject) ||
          Number(b.year || 0) - Number(a.year || 0),
      );
  }, [filtered]);

  const hasFilters = Boolean(search || sem || branch || year);

  const resetFilters = () => {
    setSearch('');
    setSem('');
    setBranch('');
    setYear('');
  };

  return (
    <div className="space-y-5">
      {/* Header + Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1b2a6b] sm:text-2xl">
              {onlySaved ? 'Saved Exam Papers' : 'Previous Year Question Papers'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              {onlySaved
                ? 'Your bookmarked PYQs stored locally in this browser for quick revision.'
                : 'Search across all semesters, branches, and years — preview inline or download directly.'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode('grouped')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'grouped'
                  ? 'bg-[#1b2a6b] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Grouped</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'list'
                  ? 'bg-[#1b2a6b] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
          </div>
        </div>

        {/* Search + Filters */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-12">
          <div className="relative col-span-2 lg:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, year, branch..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none transition focus:border-[#1b2a6b] focus:bg-white focus:ring-2 focus:ring-[#1b2a6b]/15"
            />
          </div>

          <div className="col-span-1 lg:col-span-2">
            <select
              value={sem}
              onChange={(e) => {
                const next = e.target.value;
                setSem(next);
                if (next === '1' || next === '2') setBranch('');
              }}
              aria-label="Filter by semester"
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
              aria-label="Filter by branch"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#1b2a6b] focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">
                {isCommonSem ? 'Common' : 'All Branches'}
              </option>
              {BRANCHES.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2 lg:col-span-2">
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              aria-label="Filter by year"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#1b2a6b] focus:bg-white"
            >
              <option value="">All Years</option>
              {EXAM_YEARS.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active filter bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div>
            Showing <strong className="text-slate-800">{filtered.length}</strong>{' '}
            {filtered.length === 1 ? 'paper' : 'papers'} across{' '}
            <strong className="text-slate-800">{grouped.length}</strong>{' '}
            {grouped.length === 1 ? 'subject' : 'subjects'}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-[#1b2a6b] transition hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Loading / Error / Results */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-4 w-2/3 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-1/3 rounded bg-slate-100" />
              <div className="mt-6 flex gap-2">
                <div className="h-8 w-20 rounded-lg bg-slate-100" />
                <div className="h-8 w-20 rounded-lg bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <FileText className="h-6 w-6" />
          </div>
          <h3 className="font-display text-base font-bold text-slate-800">
            {onlySaved ? 'No saved papers yet' : 'No PYQ papers match these filters'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 sm:text-sm">
            {onlySaved
              ? 'Click the bookmark icon on any paper to save it here for quick access before exams.'
              : 'Have this paper on your phone or laptop? Contribute it to help your batchmates!'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear filters
              </button>
            )}
            {!onlySaved && onJumpToContribute && (
              <button
                type="button"
                onClick={() => onJumpToContribute({ sem: sem || '3', branch: branch || 'CSE' })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b2a6b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14205a]"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                Upload a Paper
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grouped' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {grouped.map((group) => (
            <div
              key={group.key}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#1b2a6b]/35 hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-[#1b2a6b]/10 px-2 py-0.5 text-[11px] font-bold text-[#1b2a6b]">
                    Sem {group.sem}
                  </span>
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                    {getBranchLabel(group.branch)}
                  </span>
                  <span className="ml-auto text-[11px] font-medium text-slate-400">
                    {group.papers.length} {group.papers.length === 1 ? 'paper' : 'papers'}
                  </span>
                </div>

                <h3 className="mt-2.5 font-display text-base font-bold text-slate-900">
                  {group.subject}
                </h3>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                {group.papers.map((paper) => {
                  const isSaved = savedIds.includes(paper.id);
                  const dlUrl = getDownloadUrl(
                    paper.url,
                    `${group.subject}_${paper.year || 'PYQ'}`,
                  );
                  return (
                    <div
                      key={paper.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 transition hover:bg-slate-100/80"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-800">
                            {paper.year || 'Year N/A'}
                          </span>
                          {paper.variantLabel && (
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800">
                              {paper.variantLabel}
                            </span>
                          )}
                          {paper.isLocalPending && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              <Sparkles className="h-2.5 w-2.5" />
                              Your upload
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          By {paper.uploadedBy || 'Team Project'}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onToggleSave(paper.id)}
                          title={isSaved ? 'Remove bookmark' : 'Bookmark paper'}
                          className={`rounded-lg p-1.5 transition ${
                            isSaved
                              ? 'bg-amber-100 text-amber-700'
                              : 'text-slate-400 hover:bg-white hover:text-slate-700'
                          }`}
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPreview(paper)}
                          title="Preview PDF"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-[#1b2a6b] hover:text-[#1b2a6b]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">View</span>
                        </button>
                        <a
                          href={dlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Download PDF"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1b2a6b] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[#14205a]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">PDF</span>
                        </a>
                        {isModerator && !paper.isLocalPending && (
                          <button
                            type="button"
                            onClick={() => onDeletePaper(paper)}
                            title="Delete paper"
                            className="rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {flatSorted.map((paper) => {
            const isSaved = savedIds.includes(paper.id);
            const dlUrl = getDownloadUrl(
              paper.url,
              `${paper.displaySubject}_${paper.year || 'PYQ'}`,
            );
            return (
              <div
                key={paper.id}
                className="flex flex-col justify-between gap-3 p-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-slate-900">
                      {paper.displaySubject}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span>Sem {paper.sem}</span>
                      <span>·</span>
                      <span>{getBranchLabel(paper.effectiveBranch)}</span>
                      <span>·</span>
                      <span className="font-semibold text-slate-700">Year {paper.year}</span>
                      {paper.paperTag && (
                        <>
                          <span>·</span>
                          <span className="text-indigo-700">{paper.paperTag}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>By {paper.uploadedBy || 'Team Project'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onToggleSave(paper.id)}
                    className={`rounded-lg border p-2 transition ${
                      isSaved
                        ? 'border-amber-200 bg-amber-50 text-amber-600'
                        : 'border-slate-200 text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreview(paper)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#1b2a6b] hover:text-[#1b2a6b]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <a
                    href={dlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b2a6b] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14205a]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                  {isModerator && !paper.isLocalPending && (
                    <button
                      type="button"
                      onClick={() => onDeletePaper(paper)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
