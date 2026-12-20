import { ExternalLink, MapPin, GraduationCap } from 'lucide-react';
import { KUK_SYLLABUS_PORTAL_URL, SIET_OFFICIAL_URL } from '../data/syllabusData';

export default function Footer({ onJumpTo }) {
  return (
    <footer className="mt-14 border-t border-slate-200 bg-[#14205a] text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/siet-logo.jpg"
                alt="SIET Nilokheri"
                className="h-10 w-10 rounded-full border border-[#c9a227] bg-white object-cover"
              />
              <div>
                <div className="font-display text-base font-bold text-white">CampusConnect</div>
                <div className="text-xs text-[#f0c040]">SIET Nilokheri Academic Hub</div>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300/80">
              Built by Ankit Bidhan &amp; CampusConnect contributors to make PYQs and KUK syllabus freely accessible to every SIET Nilokheri student.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-display text-sm font-bold text-white">Quick Links</div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => onJumpTo('pyq')}
                className="w-fit text-left text-slate-300 hover:text-[#f0c040]"
              >
                Browse PYQ Papers
              </button>
              <button
                type="button"
                onClick={() => onJumpTo('syllabus')}
                className="w-fit text-left text-slate-300 hover:text-[#f0c040]"
              >
                KUK B.Tech Syllabus
              </button>
              <button
                type="button"
                onClick={() => onJumpTo('feedback')}
                className="w-fit text-left text-slate-300 hover:text-[#f0c040]"
              >
                Feedback &amp; Support
              </button>
              <button
                type="button"
                onClick={() => onJumpTo('contribute')}
                className="w-fit text-left text-slate-300 hover:text-[#f0c040]"
              >
                Contribute a Paper
              </button>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-display text-sm font-bold text-white">Institute &amp; University</div>
            <div className="flex items-start gap-2 text-slate-300/85">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f0c040]" />
              <span>Nilokheri, Dist. Karnal, Haryana (NH44)</span>
            </div>
            <div className="flex items-start gap-2 text-slate-300/85">
              <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f0c040]" />
              <span>Affiliated to Kurukshetra University, Kurukshetra</span>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={SIET_OFFICIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#f0c040] hover:underline"
              >
                gecnilokheri.ac.in
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={KUK_SYLLABUS_PORTAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#f0c040] hover:underline"
              >
                KUK Syllabus
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-5 text-center text-[11px] text-slate-400">
          © 2026 Campus Connect — State Institute of Engineering &amp; Technology, Nilokheri
        </div>
      </div>
    </footer>
  );
}
