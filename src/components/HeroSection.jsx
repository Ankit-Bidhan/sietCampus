import { BookOpen, FileText, UploadCloud, ExternalLink, Sparkles } from 'lucide-react';

export default function HeroSection({
  pyqCount,
  syllabusCount,
  contributorCount,
  loadingPyqs,
  onJumpTo,
}) {
  const stats = [
    {
      label: 'PYQ Papers',
      value: loadingPyqs ? '...' : pyqCount,
      sub: 'Free PDF access',
      accent: 'text-[#1b2a6b]',
    },
    {
      label: 'Syllabus Units',
      value: syllabusCount,
      sub: 'KUK B.Tech Scheme',
      accent: 'text-[#2d7a3e]',
    },
    {
      label: 'Contributors',
      value: loadingPyqs ? '...' : contributorCount,
      sub: 'Students & Faculty',
      accent: 'text-[#9a730b]',
    },
    {
      label: 'Coverage',
      value: '6 Branches',
      sub: '8 Semesters · KUK',
      accent: 'text-[#1b2a6b]',
    },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#14205a] via-[#1b2a6b] to-[#23388f] text-white">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#c9a227]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />

      <div className="relative mx-auto flex max-w-6xl flex-col items-center justify-between gap-8 px-4 py-10 sm:px-6 md:flex-row md:py-12">
        <div className="max-w-2xl text-center md:text-left">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#f0c040]/35 bg-[#c9a227]/15 px-3 py-1 text-xs font-semibold text-[#f0c040]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>SIET Nilokheri Student Academic Hub · No Login Required</span>
          </div>

          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.14]">
            All Your <span className="text-[#f0c040]">PYQs &amp; Syllabus</span> in One Fast Hub
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
            Built for students of{' '}
            <strong className="font-semibold text-white">
              State Institute of Engineering &amp; Technology, Nilokheri
            </strong>{' '}
            (affiliated to{' '}
            <a
              href="https://www.kuk.ac.in"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 text-[#f0c040] underline decoration-[#f0c040]/50 underline-offset-2 hover:text-amber-200"
            >
              Kurukshetra University
              <ExternalLink className="h-3 w-3" />
            </a>
            ). Search subjects instantly, preview PDFs inline, or upload papers to help your batchmates.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            <button
              type="button"
              onClick={() => onJumpTo('pyq')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#c9a227] px-5 py-2.5 text-sm font-bold text-[#14205a] shadow-md transition hover:-translate-y-0.5 hover:bg-[#f0c040]"
            >
              <FileText className="h-4 w-4" />
              Browse PYQ Papers
            </button>
            <button
              type="button"
              onClick={() => onJumpTo('syllabus')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:border-[#f0c040] hover:bg-white/15"
            >
              <BookOpen className="h-4 w-4" />
              Explore KUK Syllabus
            </button>
            <button
              type="button"
              onClick={() => onJumpTo('contribute')}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/30"
            >
              <UploadCloud className="h-4 w-4" />
              Contribute PDF
            </button>
          </div>
        </div>

        {/* Crest */}
        <div className="hidden shrink-0 md:flex">
          <div className="relative rounded-full border-4 border-[#c9a227] bg-white p-1 shadow-[0_0_40px_rgba(201,162,39,0.28)]">
            <img
              src="/siet-logo.jpg"
              alt="SIET Nilokheri Logo"
              className="h-40 w-40 rounded-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="border-t border-white/10 border-b-4 border-b-[#c9a227] bg-white text-slate-900 shadow-sm">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-y divide-slate-200 sm:grid-cols-4 sm:divide-y-0">
          {stats.map((stat) => (
            <div key={stat.label} className="px-4 py-3.5 text-center">
              <div className={`font-display text-2xl font-extrabold ${stat.accent}`}>
                {stat.value}
              </div>
              <div className="text-xs font-semibold text-slate-700">{stat.label}</div>
              <div className="text-[11px] text-slate-400">{stat.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
