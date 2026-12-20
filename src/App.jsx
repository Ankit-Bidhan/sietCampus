import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import PyqBrowser from './components/PyqBrowser';
import SyllabusBrowser from './components/SyllabusBrowser';
import ContributeSection from './components/ContributeSection';
import ModeratorModal from './components/ModeratorModal';
import ModeratorPanel from './components/ModeratorPanel';
import ContributorDashboard from './components/ContributorDashboard';
import PdfPreviewModal from './components/PdfPreviewModal';
import Footer from './components/Footer';
import FeedbackSection from './components/FeedbackSection';
import { SYLLABUS_DATA } from './data/syllabusData';
import {
  approveContributorRequest,
  approveSubmission,
  deletePublishedResource,
  fetchApprovedContributors,
  fetchContributorRequests,
  fetchLiveSyllabus,
  fetchPYQs,
  fetchPendingSubmissions,
  fetchPyqUploadAudits,
  fetchFeedbackReports,
  updateProblemReportStatus,
  fetchMyPyqUploadAudits,
  rejectContributorRequest,
  rejectSubmission,
  revokeContributor,
  signOutModerator,
  subscribeAuthState,
} from './lib/firebase';

const SAVED_STORAGE_KEY = 'cc_saved_pyq_ids_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState('pyq');
  const [pyqs, setPyqs] = useState([]);
  const [liveSyllabus, setLiveSyllabus] = useState([]);
  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [loadingPyqs, setLoadingPyqs] = useState(true);
  const [pyqError, setPyqError] = useState('');
  const [previewPaper, setPreviewPaper] = useState(null);
  const [pyqInitialSearch, setPyqInitialSearch] = useState('');
  const [contributePrefill, setContributePrefill] = useState(null);

  const [firebaseUser, setFirebaseUser] = useState(null);
  const [moderator, setModerator] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cc_moderator_v1') || 'null');
    } catch {
      return null;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [requests, setRequests] = useState([]);
  const [approvedContributors, setApprovedContributors] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [pyqUploadAudits, setPyqUploadAudits] = useState([]);
  const [feedbackReports, setFeedbackReports] = useState([]);
  const [myPyqUploadAudits, setMyPyqUploadAudits] = useState([]);
  const [loadingMyDashboard, setLoadingMyDashboard] = useState(false);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [toast, setToast] = useState(null);

  const mainSectionRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Load public PYQs + Live Syllabus on mount
  useEffect(() => {
    let active = true;
    Promise.all([fetchPYQs(), fetchLiveSyllabus()])
      .then(([pyqDocs, sylDocs]) => {
        if (!active) return;
        setPyqs(pyqDocs);
        setLiveSyllabus(sylDocs);
      })
      .catch((err) => {
        if (!active) return;
        console.error('Error loading PYQs:', err);
        setPyqError('Could not load PYQ papers from Firestore. Please check your internet connection.');
      })
      .finally(() => {
        if (active) setLoadingPyqs(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync Firebase Auth state
  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setFirebaseUser(user || null);
      if (!user) {
        setModerator(null);
        localStorage.removeItem('cc_moderator_v1');
        setRequests([]);
        setApprovedContributors([]);
        setSubmissions([]);
        setPyqUploadAudits([]);
        setMyPyqUploadAudits([]);
      }
    });
    return unsub;
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!moderator || (moderator.role !== 'admin' && moderator.role !== 'teacher')) return;
    setLoadingAdminData(true);
    try {
      const [subs, reqs, contribs, audits, feedback] = await Promise.all([
        fetchPendingSubmissions(),
        moderator.role === 'admin' ? fetchContributorRequests() : Promise.resolve([]),
        moderator.role === 'admin' ? fetchApprovedContributors() : Promise.resolve([]),
        moderator.role === 'admin' ? fetchPyqUploadAudits() : Promise.resolve([]),
        moderator.role === 'admin' ? fetchFeedbackReports() : Promise.resolve([]),
      ]);
      setSubmissions(subs);
      setRequests(reqs);
      setApprovedContributors(contribs);
      setPyqUploadAudits(audits);
      setFeedbackReports(feedback);
    } finally {
      setLoadingAdminData(false);
    }
  }, [moderator]);

  useEffect(() => {
    if (!moderator || (moderator.role !== 'admin' && moderator.role !== 'teacher')) return;
    let active = true;
    Promise.all([
      fetchPendingSubmissions(),
      moderator.role === 'admin' ? fetchContributorRequests() : Promise.resolve([]),
      moderator.role === 'admin' ? fetchApprovedContributors() : Promise.resolve([]),
      moderator.role === 'admin' ? fetchPyqUploadAudits() : Promise.resolve([]),
      moderator.role === 'admin' ? fetchFeedbackReports() : Promise.resolve([]),
    ]).then(([subs, reqs, contribs, audits, feedback]) => {
      if (!active) return;
      setSubmissions(subs);
      setRequests(reqs);
      setApprovedContributors(contribs);
      setPyqUploadAudits(audits);
      setFeedbackReports(feedback);
    });
    return () => {
      active = false;
    };
  }, [moderator]);

  useEffect(() => {
    if (moderator?.role !== 'contributor' || !firebaseUser) {
      if (moderator?.role !== 'contributor') setMyPyqUploadAudits([]);
      return;
    }
    let active = true;
    setLoadingMyDashboard(true);
    fetchMyPyqUploadAudits()
      .then((audits) => { if (active) setMyPyqUploadAudits(audits); })
      .catch((err) => {
        console.error('Could not load contributor dashboard:', err);
        if (active) showToast(err.message || 'Could not load your upload history.', 'error');
      })
      .finally(() => { if (active) setLoadingMyDashboard(false); });
    return () => { active = false; };
  }, [moderator, firebaseUser?.uid, showToast]);

  const toggleSave = (paperId) => {
    setSavedIds((prev) => {
      const next = prev.includes(paperId)
        ? prev.filter((id) => id !== paperId)
        : [...prev, paperId];
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const jumpToTab = (tab, { prefill = null, search = '' } = {}) => {
    if (prefill) setContributePrefill(prefill);
    if (search) setPyqInitialSearch(search);
    setActiveTab(tab);
    setTimeout(() => {
      mainSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const contributorCount = useMemo(() => {
    const set = new Set(pyqs.map((p) => (p.uploadedBy || 'Team Project').trim()));
    return set.size;
  }, [pyqs]);

  const handleContributionSubmitted = async (docItem, meta = {}) => {
    if (meta.mode === 'pending') {
      showToast('PYQ submitted successfully. It will be published after Admin approval.');
      return;
    }
    if (docItem.resourceType === 'syllabus') {
      setLiveSyllabus((prev) => [docItem, ...prev]);
    } else {
      setPyqs((prev) => [docItem, ...prev]);
      if (moderator?.role === 'admin') {
        try {
          setPyqUploadAudits(await fetchPyqUploadAudits());
        } catch (err) {
          console.error('Could not refresh PYQ uploader audit records:', err);
        }
      }
    }
    showToast('Published live to CampusConnect!');
  };

  const handleUpdateProblemStatus = async (reportId, status, statusMessage) => {
    try {
      await updateProblemReportStatus(reportId, status, statusMessage);
      setFeedbackReports((prev) => prev.map((item) => item.id === reportId
        ? { ...item, status, statusMessage }
        : item));
      showToast('Problem report status updated.');
    } catch (err) {
      showToast(err.message || 'Could not update report status.', 'error');
    }
  };

  const handleApproveRequest = async (req) => {
    try {
      const { approvedDoc, authStatus, emailStatus } = await approveContributorRequest(req, {
        createAuthAccount: true,
      });
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
      setApprovedContributors((prev) => [
        { id: approvedDoc.email, ...approvedDoc },
        ...prev.filter((c) => c.email !== approvedDoc.email),
      ]);

      if (authStatus === 'already-exists') {
        showToast(`Approved ${req.name}. Existing account and password were kept unchanged.`);
      } else if (emailStatus === 'sent') {
        showToast(`Approved ${req.name}. Password setup email sent to ${approvedDoc.email}.`);
      } else if (emailStatus === 'failed') {
        showToast(`Approved ${req.name}, but setup email failed. Use Forgot Password after checking Firebase email settings.`, 'error');
      } else {
        showToast(`Approved ${req.name}.`);
      }
    } catch (err) {
      showToast(err.message || 'Could not approve request.', 'error');
    }
  };

  const handleRejectRequest = async (reqId) => {
    try {
      await rejectContributorRequest(reqId);
      setRequests((prev) => prev.filter((r) => r.id !== reqId));
      showToast('Contributor request rejected.');
    } catch (err) {
      showToast(err.message || 'Could not reject request.', 'error');
    }
  };

  const handleRevokeContributor = async (email) => {
    if (!window.confirm(`Revoke contributor access for ${email}?`)) return;
    try {
      await revokeContributor(email);
      setApprovedContributors((prev) => prev.filter((c) => c.email !== email));
      showToast('Contributor access revoked.');
    } catch (err) {
      showToast(err.message || 'Could not revoke access.', 'error');
    }
  };

  const handleApproveSubmission = async (sub) => {
    try {
      const published = await approveSubmission(sub);
      setSubmissions((prev) => prev.filter((s) => s.id !== sub.id));
      if (sub.uploadAuditId) {
        setPyqUploadAudits((prev) => prev.map((audit) =>
          audit.id === sub.uploadAuditId
            ? { ...audit, status: 'approved', pyqId: published.id }
            : audit
        ));
      }
      if (sub.resourceType === 'syllabus') {
        setLiveSyllabus((prev) => [published, ...prev]);
      } else {
        setPyqs((prev) => [published, ...prev]);
      }
      showToast(`Approved "${sub.subject}"!`);
    } catch (err) {
      console.error('[PYQ approval failed]', {
        code: err?.code,
        message: err?.message,
        name: err?.name,
        submissionId: sub?.id,
        uploadAuditId: sub?.uploadAuditId,
      }, err);
      showToast(err.message || 'Approval failed.', 'error');
    }
  };

  const handleRejectSubmission = async (submission) => {
    try {
      await rejectSubmission(submission);
      setSubmissions((prev) => prev.filter((s) => s.id !== submission.id));
      if (submission.uploadAuditId) {
        setPyqUploadAudits((prev) => prev.map((audit) =>
          audit.id === submission.uploadAuditId
            ? { ...audit, status: 'rejected' }
            : audit
        ));
      }
      showToast('Submission removed.');
    } catch (err) {
      showToast(err.message || 'Could not remove submission.', 'error');
    }
  };

  const handleDeletePaper = async (paper) => {
    if (!window.confirm(`Delete "${paper.displaySubject || paper.subject}" (${paper.year})?`)) {
      return;
    }
    try {
      await deletePublishedResource(paper.id, 'pyq');
      setPyqs((prev) => prev.filter((p) => p.id !== paper.id));
      showToast('PYQ paper deleted.');
    } catch (err) {
      showToast(err.message || 'Delete failed (check Firestore permissions).', 'error');
    }
  };

  const handleDeleteSyllabus = async (item) => {
    if (!window.confirm(`Delete syllabus PDF "${item.subject}"?`)) return;
    try {
      await deletePublishedResource(item.id, 'syllabus');
      setLiveSyllabus((prev) => prev.filter((s) => s.id !== item.id));
      showToast('Syllabus PDF deleted.');
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  };

  const handleSignOut = async () => {
    await signOutModerator();
    setModerator(null);
    localStorage.removeItem('cc_moderator_v1');
    if (activeTab === 'moderator') setActiveTab('pyq');
    showToast('Signed out.');
  };

  const isAdmin = moderator?.role === 'admin';
  const isModeratorOrTeacher = moderator?.role === 'admin' || moderator?.role === 'teacher';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-16 md:pb-0">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => jumpToTab(tab)}
        savedCount={savedIds.length}
        moderator={moderator}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
        onOpenContributorDashboard={() => jumpToTab('contributor-dashboard')}
        pendingCount={requests.length + submissions.length}
      />

      <HeroSection
        pyqCount={pyqs.length}
        syllabusCount={SYLLABUS_DATA.length + liveSyllabus.length}
        contributorCount={contributorCount}
        loadingPyqs={loadingPyqs}
        onJumpTo={(tab) => jumpToTab(tab)}
      />

      <main
        ref={mainSectionRef}
        className="mx-auto w-full max-w-6xl flex-1 scroll-mt-16 px-3.5 py-6 sm:px-6 sm:py-8"
      >
        {activeTab === 'pyq' && (
          <PyqBrowser
            key={`pyq-${pyqInitialSearch}`}
            pyqs={pyqs}
            loading={loadingPyqs}
            error={pyqError}
            savedIds={savedIds}
            onToggleSave={toggleSave}
            onPreview={setPreviewPaper}
            onJumpToContribute={(prefill) => jumpToTab('contribute', { prefill })}
            isModerator={isModeratorOrTeacher}
            onDeletePaper={handleDeletePaper}
            initialSearch={pyqInitialSearch}
          />
        )}

        {activeTab === 'saved' && (
          <PyqBrowser
            pyqs={pyqs}
            loading={loadingPyqs}
            error={pyqError}
            savedIds={savedIds}
            onToggleSave={toggleSave}
            onPreview={setPreviewPaper}
            onlySaved
            isModerator={false}
          />
        )}

        {activeTab === 'syllabus' && (
          <SyllabusBrowser
            liveSyllabus={liveSyllabus}
            onPreviewPdf={setPreviewPaper}
            onFindPyqsForSubject={(subjectName) =>
              jumpToTab('pyq', { search: subjectName.split('(')[0].trim() })
            }
            onJumpToContribute={(prefill) => jumpToTab('contribute', { prefill })}
            isAdmin={isAdmin}
            onDeleteSyllabus={handleDeleteSyllabus}
          />
        )}

        {activeTab === 'feedback' && <FeedbackSection />}

        {activeTab === 'contribute' && (
          <ContributeSection
            key={`contrib-${moderator?.role || 'guest'}-${contributePrefill?.resourceType || 'pyq'}-${contributePrefill?.sem || ''}-${contributePrefill?.branch || ''}`}
            pyqs={pyqs}
            moderator={moderator}
            prefill={contributePrefill}
            onSubmitted={handleContributionSubmitted}
            onRequestSubmitted={(req, meta) => {
              if (meta?.savedToFirestore) {
                setRequests((prev) => [req, ...prev]);
                showToast('Contributor request submitted for Admin approval!');
              }
            }}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {activeTab === 'contributor-dashboard' && moderator?.role === 'contributor' && (
          <ContributorDashboard
            contributor={moderator}
            audits={myPyqUploadAudits}
            loading={loadingMyDashboard}
          />
        )}

        {activeTab === 'moderator' && isModeratorOrTeacher && (
          <ModeratorPanel
            moderator={moderator}
            requests={requests}
            approvedContributors={approvedContributors}
            submissions={submissions}
            pyqUploadAudits={pyqUploadAudits}
          feedbackReports={feedbackReports}
          onUpdateProblemStatus={handleUpdateProblemStatus}
            loading={loadingAdminData}
            onApproveRequest={handleApproveRequest}
            onRejectRequest={handleRejectRequest}
            onRevokeContributor={handleRevokeContributor}
            onApproveSubmission={handleApproveSubmission}
            onRejectSubmission={handleRejectSubmission}
            onPreview={setPreviewPaper}
            onRefresh={refreshAdminData}
          />
        )}
      </main>

      <Footer onJumpTo={(tab) => jumpToTab(tab)} />

      <PdfPreviewModal
        key={previewPaper?.id || 'none'}
        paper={previewPaper}
        isSaved={previewPaper ? savedIds.includes(previewPaper.id) : false}
        onToggleSave={toggleSave}
        onClose={() => setPreviewPaper(null)}
      />

      <ModeratorModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(user) => {
          setModerator(user);
          localStorage.setItem('cc_moderator_v1', JSON.stringify(user));
          showToast(`Signed in as ${user.name} (${user.role})`);
        }}
      />

      {toast && (
        <div
          className={`fixed right-4 bottom-20 z-50 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg md:bottom-5 sm:text-sm ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-[#2d7a3e]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
