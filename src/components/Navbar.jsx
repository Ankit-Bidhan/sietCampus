import { BookOpen, FileText, UploadCloud, Bookmark, ShieldCheck, LogOut, LogIn, MessageSquare } from 'lucide-react';

export default function Navbar({
  activeTab,
  onSelectTab,
  savedCount,
  moderator,
  onOpenAuth,
  onSignOut,
  onOpenContributorDashboard,
  pendingCount,
}) {
  const tabs = [
    { id: 'pyq', label: 'PYQs', fullLabel: 'PYQ Papers', icon: FileText },
    { id: 'syllabus', label: 'Syllabus', fullLabel: 'Syllabus', icon: BookOpen },
    { id: 'contribute', label: 'Contribute', fullLabel: 'Contribute', icon: UploadCloud },
    { id: 'feedback', label: 'Feedback', fullLabel: 'Feedback & Support', icon: MessageSquare },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#14205a]/95 text-white shadow-lg backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectTab('pyq')}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left transition hover:opacity-90 md:flex-initial"
          >
            <img
              src="/siet-logo.jpg"
              alt="SIET Nilokheri Crest"
              className="h-9 w-9 shrink-0 rounded-full border-2 border-[#c9a227] bg-white object-cover shadow-sm sm:h-10 sm:w-10"
            />
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold leading-tight tracking-tight text-white sm:text-base">
                CampusConnect
              </div>
              <div className="truncate text-[11px] font-medium text-[#f0c040]">
                <span className="sm:hidden">SIET Nilokheri</span>
                <span className="hidden sm:inline">SIET Nilokheri · PYQ &amp; Syllabus</span>
              </div>
            </div>
          </button>

          {/* Desktop Nav Tabs */}
          <nav className="hidden items-center gap-1 rounded-xl bg-white/10 p-1 md:flex">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#c9a227] text-[#14205a] shadow-sm'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.fullLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('saved')}
              title="Saved for Exam Prep"
              className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:inline-flex sm:text-sm ${
                activeTab === 'saved'
                  ? 'border-[#f0c040] bg-[#f0c040]/20 text-[#f0c040]'
                  : 'border-white/20 bg-white/5 text-white/90 hover:border-white/40 hover:bg-white/10'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              <span>Saved</span>
              <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[11px] leading-none">
                {savedCount}
              </span>
            </button>

            {moderator ? (
              <div className="flex items-center gap-1.5">
                {moderator.role === 'admin' || moderator.role === 'teacher' ? (
                  <button
                    type="button"
                    onClick={() => onSelectTab('moderator')}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                      activeTab === 'moderator'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span className="max-w-[90px] truncate sm:max-w-none">{moderator.name}</span>
                    {pendingCount > 0 && (
                      <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenContributorDashboard}
                    title="Open my contributor dashboard"
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      activeTab === 'contributor-dashboard'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    <span className="max-w-[90px] truncate sm:max-w-none">{moderator.name}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-lg border border-white/20 p-1.5 text-white/80 transition hover:border-rose-300/60 hover:bg-rose-500/20 hover:text-rose-100"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 rounded-lg bg-[#c9a227] px-3 py-1.5 text-xs font-bold text-[#14205a] transition hover:bg-[#f0c040] sm:text-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Thumb-friendly Sticky Bottom Navigation on Mobile */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 py-1 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur-md md:hidden"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                isActive ? 'text-[#1b2a6b]' : 'text-slate-500'
              }`}
            >
              <div
                className={`rounded-lg px-3 py-1 ${
                  isActive ? 'bg-[#1b2a6b]/10 text-[#1b2a6b]' : ''
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span>{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onSelectTab('saved')}
          className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
            activeTab === 'saved' ? 'text-[#1b2a6b]' : 'text-slate-500'
          }`}
        >
          <div
            className={`relative rounded-lg px-3 py-1 ${
              activeTab === 'saved' ? 'bg-[#1b2a6b]/10 text-[#1b2a6b]' : ''
            }`}
          >
            <Bookmark className="h-4 w-4" />
            {savedCount > 0 && (
              <span className="absolute -top-0.5 right-1 rounded-full bg-[#c9a227] px-1 text-[9px] font-bold text-[#14205a]">
                {savedCount}
              </span>
            )}
          </div>
          <span>Saved</span>
        </button>
      </nav>
    </>
  );
}
