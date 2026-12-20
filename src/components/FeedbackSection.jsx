import { useState } from 'react';
import { AlertCircle, Lightbulb, MessageSquare, Search, CheckCircle2, Clock3 } from 'lucide-react';
import { submitFeedback, lookupProblemReport } from '../lib/firebase';

const TYPES = [
  { value: 'problem', label: 'Report a Problem', icon: AlertCircle },
  { value: 'suggestion', label: 'Suggestion', icon: Lightbulb },
  { value: 'feedback', label: 'General Feedback', icon: MessageSquare },
];

export default function FeedbackSection() {
  const [type, setType] = useState('problem');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [trackingId, setTrackingId] = useState('');
  const [submittedId, setSubmittedId] = useState('');
  const [notice, setNotice] = useState('');
  const [lookupId, setLookupId] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookingUp, setLookingUp] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (message.trim().length < 10) { setNotice('Please describe it in at least 10 characters.'); return; }
    setSending(true); setNotice('');
    try {
      const result = await submitFeedback({ type, name, email, message });
      setSubmittedId(result.trackingId || '');
      setNotice(type === 'problem' ? 'Problem report submitted. Save your Tracking ID to check its status.' : 'Thank you! Your response has been submitted.');
      setMessage(''); setName(''); setEmail('');
    } catch (error) {
      setNotice(error.message || 'Could not submit right now. Please try again.');
    } finally { setSending(false); }
  };

  const handleLookup = async (event) => {
    event.preventDefault(); setLookingUp(true); setLookupResult(null); setNotice('');
    try {
      const result = await lookupProblemReport(lookupId.trim());
      setLookupResult(result);
    } catch (error) { setNotice(error.message || 'Could not find that tracking ID.'); }
    finally { setLookingUp(false); }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Help us improve</p>
        <h2 className="mt-2 font-display text-2xl font-extrabold text-slate-900">Feedback &amp; Support</h2>
        <p className="mt-2 text-sm text-slate-600">Report a website issue, share an idea, or tell us what you think.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="grid gap-2 sm:grid-cols-3">
          {TYPES.map(({ value, label, icon: Icon }) => (
            <button key={value} type="button" onClick={() => { setType(value); setSubmittedId(''); setNotice(''); }}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition ${type === value ? 'border-[#1b2a6b] bg-indigo-50 text-[#1b2a6b]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">Name (optional)<input value={name} onChange={e => setName(e.target.value)} maxLength={80} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-indigo-500" placeholder="Your name" /></label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">Email (optional)<input type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={120} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-indigo-500" placeholder="you@example.com" /></label>
        </div>
        <label className="block space-y-1 text-xs font-semibold text-slate-700"> {type === 'problem' ? 'Describe the problem' : type === 'suggestion' ? 'Your suggestion' : 'Your feedback'}
          <textarea required minLength={10} maxLength={2000} rows={5} value={message} onChange={e => setMessage(e.target.value)} className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-indigo-500" placeholder={type === 'problem' ? 'Which page or feature has an issue? What happened?' : 'Write your message here...'} />
        </label>
        <button disabled={sending} className="rounded-xl bg-[#1b2a6b] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#263982] disabled:opacity-60">{sending ? 'Submitting...' : 'Submit'}</button>
        {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
        {submittedId && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm"><strong className="block text-emerald-900">Your Tracking ID</strong><code className="mt-1 block break-all text-base font-bold text-emerald-900">{submittedId}</code><p className="mt-1 text-xs text-emerald-800">Save this ID. You will need it to check your problem report status.</p></div>}
      </form>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2"><Search className="h-5 w-5 text-indigo-700"/><h3 className="font-display text-lg font-bold text-slate-900">Track a reported problem</h3></div>
        <p className="mt-1 text-xs text-slate-500">Enter the Tracking ID you received after reporting a problem.</p>
        <form onSubmit={handleLookup} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input required value={lookupId} onChange={e => setLookupId(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" placeholder="Enter Tracking ID"/>
          <button disabled={lookingUp} className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{lookingUp ? 'Checking...' : 'Check Status'}</button>
        </form>
        {lookupResult && <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="flex items-center gap-2 text-sm font-bold text-slate-900">{lookupResult.status === 'Resolved' ? <CheckCircle2 className="h-4 w-4 text-emerald-600"/> : <Clock3 className="h-4 w-4 text-amber-600"/>}{lookupResult.status}</div><p className="mt-2 text-xs text-slate-600">{lookupResult.message}</p><p className="mt-2 text-[11px] text-slate-400">Tracking ID: {lookupResult.trackingId}</p></div>}
      </div>
    </section>
  );
}
