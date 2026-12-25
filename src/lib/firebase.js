import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';

// Existing SIET Nilokheri Firebase project config (migrated from original app)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyD8a44AQf81SY8fkvyKFV9gGsZ-X3ubgY4',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'smart-campus-connect-siet.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'smart-campus-connect-siet',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'smart-campus-connect-siet.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '654877774859',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:654877774859:web:fef7926800f07400dbe30e',
};

export const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'dhdxrb98h';
export const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'pyq_upload';

const app = getApps().find((a) => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Static admin/teacher accounts preserved from the original app
const STATIC_EMAIL_MAP = {
  '13141516': { email: 'ankitbidhanjaat@gmail.com', role: 'admin', name: 'Admin' },
  '123456789': { email: 'divya.teacher@campusconnect.local', role: 'teacher', name: 'Miss Divya' },
};

function mapAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return 'Incorrect password or credentials. Use "Forgot password?" if needed.';
  }
  if (code === 'auth/user-not-found') {
    return 'No Firebase Auth account found for this email.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed attempts. Please wait a few minutes or reset your password.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Firebase. Check your internet connection.';
  }
  if (code === 'permission-denied') {
    return 'Firestore permission denied while looking up your Roll No. Try logging in with your email address instead.';
  }
  return err?.message || 'Login failed. Please verify your credentials.';
}

/**
 * Fetch all published PYQ documents from the existing Firestore `PYQs` collection.
 */
export async function fetchPYQs() {
  const snapshot = await getDocs(collection(db, 'PYQs'));
  return snapshot.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  }));
}

/**
 * Fetch live Syllabus documents from Firestore `Syllabus` collection if configured.
 */
export async function fetchLiveSyllabus() {
  try {
    const snapshot = await getDocs(collection(db, 'Syllabus'));
    return snapshot.docs
      .map((d) => ({ id: d.id, source: 'firestore', ...d.data() }))
      .filter((item) => item.portalVersion === 2);
  } catch {
    return [];
  }
}

/**
 * Submit a student's "Request to Become Contributor" application.
 */
export async function submitContributorRequest(requestData) {
  const payload = {
    name: requestData.name.trim(),
    email: requestData.email.trim().toLowerCase(),
    rollNo: String(requestData.rollNo).trim(),
    branch: requestData.branch,
    currentYear: requestData.currentYear, // e.g. "2nd Year"
    note: (requestData.note || '').trim(),
    status: 'pending',
    submittedAt: new Date().toLocaleDateString('en-GB'),
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'ContributorRequests'), payload);
  return { id: docRef.id, ...payload };
}

/**
 * Fetch pending contributor requests (Admin only).
 */
export async function fetchContributorRequests() {
  try {
    const q = query(collection(db, 'ContributorRequests'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    try {
      const snapshot = await getDocs(collection(db, 'ContributorRequests'));
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch {
      return [];
    }
  }
}

/**
 * Fetch all approved contributors (Admin only).
 */
export async function fetchApprovedContributors() {
  try {
    const snapshot = await getDocs(collection(db, 'ApprovedContributors'));
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

/**
 * Approve a contributor request:
 * 1. Saves record in `ApprovedContributors` (doc ID = normalized email) so they are recognized on login.
 * 2. Optionally creates their Firebase Auth account (via a secondary app instance so Admin stays signed in!)
 *    and maps `RollIndex/{rollNo}` -> `{ email }`.
 * 3. Removes the request from `ContributorRequests`.
 */
function createOneTimeRandomPassword() {
  // A strong, unshared password is used only to create the Auth account.
  // The contributor replaces it through Firebase's password-reset email.
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function approveContributorRequest(request, { createAuthAccount = true } = {}) {
  const email = request.email.trim().toLowerCase();
  const rollNo = String(request.rollNo).trim();

  let authStatus = 'linked-existing';
  let emailStatus = 'not-sent';

  if (createAuthAccount) {
    const secondaryApp =
      getApps().find((a) => a.name === 'SecondaryAuth') ||
      initializeApp(firebaseConfig, 'SecondaryAuth');
    const secondaryAuth = getAuth(secondaryApp);

    try {
      const oneTimePassword = createOneTimeRandomPassword();
      await createUserWithEmailAndPassword(secondaryAuth, email, oneTimePassword);
      authStatus = 'created';
    } catch (err) {
      if (err?.code === 'auth/email-already-in-use') {
        authStatus = 'already-exists';
      } else {
        throw err;
      }
    }

    // Never leave the secondary Auth instance signed in as the newly-created user.
    await signOut(secondaryAuth).catch(() => {});
  }

  // Ensure RollIndex maps rollNo -> email so they can log in with Roll No. OR Email
  try {
    await setDoc(doc(db, 'RollIndex', rollNo), { email }, { merge: true });
  } catch {
    // ignore if RollIndex rules block
  }

  const approvedDoc = {
    name: request.name,
    email,
    rollNo,
    branch: request.branch,
    currentYear: request.currentYear,
    approvedAt: new Date().toLocaleDateString('en-GB'),
    role: 'contributor',
  };

  await setDoc(doc(db, 'ApprovedContributors', email), approvedDoc, { merge: true });
  await deleteDoc(doc(db, 'ContributorRequests', request.id));

  // Send the setup link only for a newly-created account. Existing accounts
  // keep their current password and are not sent an unsolicited reset email.
  if (authStatus === 'created') {
    try {
      const secondaryApp =
        getApps().find((a) => a.name === 'SecondaryAuth') ||
        initializeApp(firebaseConfig, 'SecondaryAuth');
      await sendPasswordResetEmail(getAuth(secondaryApp), email);
      emailStatus = 'sent';
    } catch (err) {
      console.error('Contributor approved, but password setup email could not be sent:', err);
      emailStatus = 'failed';
    }
  } else {
    emailStatus = 'existing-account';
  }

  return { approvedDoc, authStatus, emailStatus };
}

export async function rejectContributorRequest(requestId) {
  await deleteDoc(doc(db, 'ContributorRequests', requestId));
}

export async function revokeContributor(email) {
  await deleteDoc(doc(db, 'ApprovedContributors', email.toLowerCase()));
}

/**
 * Fetch private PYQ uploader audit records. Firestore rules restrict this to Admin.
 */
export async function fetchPyqUploadAudits() {
  const snapshot = await getDocs(collection(db, 'PYQUploadAudit'));
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Contributors can read only their own audit history. Firestore rules also
 * require both the authenticated email and UID to match every returned record.
 */
export async function fetchMyPyqUploadAudits() {
  const user = auth.currentUser;
  if (!user?.email || !user?.uid) {
    throw new Error('Please sign in to view your contributor dashboard.');
  }
  const q = query(
    collection(db, 'PYQUploadAudit'),
    where('uploaderEmail', '==', user.email.toLowerCase()),
    where('uploaderUid', '==', user.uid),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Fetch pending community submissions (for signed-in moderators).
 */
export async function fetchPendingSubmissions() {
  try {
    const q = query(collection(db, 'PYQSubmissions'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));
  } catch {
    try {
      const snapshot = await getDocs(collection(db, 'PYQSubmissions'));
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch {
      return [];
    }
  }
}

/**
 * Upload a PDF to Cloudinary using a short-lived server-generated signature.
 * The server verifies the Firebase ID token and checks the uploader's role.
 */
export async function uploadPdfToCloudinary(file, onProgress, maxSizeBytes = 1 * 1024 * 1024, resourceType = 'pyq') {
  if (!file) throw new Error('Please select a PDF file.');
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Only PDF files are allowed.');
  }
  const expectedLimit = resourceType === 'syllabus' ? 5 * 1024 * 1024 : 1 * 1024 * 1024;
  if (file.size > Math.min(maxSizeBytes, expectedLimit)) {
    throw new Error(`File size must not exceed ${expectedLimit / (1024 * 1024)} MB.`);
  }
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in before uploading.');
  const idToken = await user.getIdToken();
  const signResponse = await fetch('/.netlify/functions/cloudinary-signature', {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ resourceType }),
  });
  const signed = await signResponse.json().catch(() => ({}));
  if (!signResponse.ok) throw new Error(signed.error || 'Upload authorization failed.');

  return new Promise((resolve, reject) => {
    const url = `https://api.cloudinary.com/v1_1/${signed.cloudName}/raw/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', signed.apiKey);
    formData.append('timestamp', String(signed.timestamp));
    formData.append('folder', signed.folder);
    formData.append('upload_preset', signed.uploadPreset);
    formData.append('allowed_formats', signed.allowedFormats);
    formData.append('signature', signed.signature);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
          resolve({ url: data.secure_url, publicId: data.public_id, bytes: data.bytes });
        } else {
          reject(new Error(data?.error?.message || 'Cloudinary upload failed.'));
        }
      } catch {
        reject(new Error('Invalid response from Cloudinary.'));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading PDF to Cloudinary.'));
    xhr.send(formData);
  });
}

/**
 * Save a contributed resource (PYQ or Syllabus).
 * - Only `admin` can write to `Syllabus`.
 * - `admin`, `teacher`, and approved `contributor` can publish PYQs directly to `PYQs`.
 */
export async function submitResourceToFirestore(payload, { userRole = 'student' } = {}) {
  const isSyllabus = payload.resourceType === 'syllabus';
  if (isSyllabus && userRole !== 'admin') {
    throw new Error('Only Admin can upload official Syllabus PDFs.');
  }

  const canPublishPyq = userRole === 'admin' || userRole === 'contributor';
  if (!canPublishPyq) {
    throw new Error('Only approved contributors or admins can upload PYQ papers.');
  }

  const user = auth.currentUser;
  if (!user?.email || !user?.uid) {
    throw new Error('Please sign in with your Firebase account before uploading.');
  }

  const targetCollection = isSyllabus ? 'Syllabus' : 'PYQs';
  const docData = {
    subject: payload.subject,
    subjectCode: payload.subjectCode || '',
    sem: Number(payload.sem),
    branch: Number(payload.sem) > 2 ? payload.branch : null,
    year: Number(payload.year),
    paperTag: payload.paperTag || (isSyllabus ? 'SIET Nilokheri Verified Syllabus' : 'Regular'),
    resourceType: isSyllabus ? 'syllabus' : 'pyq',
    url: payload.url,
    publicId: payload.publicId || '',
    uploadedBy: payload.uploadedBy || 'SIET Contributor',
    uploadedAt: new Date().toLocaleDateString('en-GB'),
    status: 'approved',
    ...(isSyllabus ? { portalVersion: 2, institution: 'SIET Nilokheri' } : {}),
    createdAt: serverTimestamp(),
  };

  // Syllabus remains Admin-only and does not need a PYQ uploader audit record.
  if (isSyllabus) {
    const docRef = await addDoc(collection(db, targetCollection), docData);
    return { id: docRef.id, targetCollection, ...docData };
  }

  // Publish the public PYQ and its private audit record atomically.
  const pyqRef = doc(collection(db, 'PYQs'));
  const auditRef = doc(db, 'PYQUploadAudit', pyqRef.id);
  const publicData = { ...docData, uploadAuditId: auditRef.id };
  const auditData = {
    uploaderEmail: user.email.toLowerCase(),
    uploaderUid: user.uid,
    displayName: docData.uploadedBy,
    subject: docData.subject,
    sem: docData.sem,
    branch: docData.branch,
    year: docData.year,
    pyqId: pyqRef.id,
    submissionId: null,
    status: 'published',
    createdAt: serverTimestamp(),
  };
  const batch = writeBatch(db);
  batch.set(pyqRef, publicData);
  batch.set(auditRef, auditData);
  await batch.commit();
  return { id: pyqRef.id, targetCollection: 'PYQs', ...publicData };
}

/**
 * Queue an approved contributor's PYQ for Admin review before publication.
 */
export async function submitPyqSubmission(payload, { userRole = 'student' } = {}) {
  if (userRole !== 'contributor') {
    throw new Error('Only approved contributors can submit PYQ papers for review.');
  }
  const user = auth.currentUser;
  const currentEmail = user?.email?.toLowerCase();
  if (!currentEmail || !user?.uid) {
    throw new Error('Please sign in with your approved contributor account.');
  }
  const contributorSnap = await getDoc(doc(db, 'ApprovedContributors', currentEmail));
  if (!contributorSnap.exists()) {
    throw new Error('Your account is not an approved contributor.');
  }

  const submissionRef = doc(collection(db, 'PYQSubmissions'));
  const auditRef = doc(db, 'PYQUploadAudit', submissionRef.id);
  const docData = {
    subject: payload.subject,
    subjectCode: payload.subjectCode || '',
    sem: Number(payload.sem),
    branch: Number(payload.sem) > 2 ? payload.branch : null,
    year: Number(payload.year),
    paperTag: payload.paperTag || 'Regular',
    resourceType: 'pyq',
    url: payload.url,
    publicId: payload.publicId || '',
    uploadedBy: payload.uploadedBy || contributorSnap.data().name || currentEmail,
    uploadAuditId: auditRef.id,
    status: 'pending',
    createdAt: serverTimestamp(),
  };
  const auditData = {
    uploaderEmail: currentEmail,
    uploaderUid: user.uid,
    displayName: docData.uploadedBy,
    subject: docData.subject,
    sem: docData.sem,
    branch: docData.branch,
    year: docData.year,
    pyqId: null,
    submissionId: submissionRef.id,
    status: 'pending',
    createdAt: serverTimestamp(),
  };
  const batch = writeBatch(db);
  batch.set(submissionRef, docData);
  batch.set(auditRef, auditData);
  await batch.commit();
  return { id: submissionRef.id, ...docData };
}

export async function approveSubmission(submission) {
  const targetCollection = submission.resourceType === 'syllabus' ? 'Syllabus' : 'PYQs';
  const {
    id,
    status: _status,
    createdAt: _createdAt,
    submittedBy: _submittedBy,
    submittedByUid: _submittedByUid,
    uploadAuditId,
    ...rest
  } = submission;

  const createdRef = targetCollection === 'PYQs' && uploadAuditId
    ? doc(db, 'PYQs', id)
    : doc(collection(db, targetCollection));
  const publicData = {
    ...rest,
    ...(uploadAuditId ? { uploadAuditId } : {}),
    status: 'approved',
    approvedAt: new Date().toLocaleDateString('en-GB'),
  };

  const batch = writeBatch(db);
  batch.set(createdRef, publicData);
  if (uploadAuditId && targetCollection === 'PYQs') {
    batch.update(doc(db, 'PYQUploadAudit', uploadAuditId), {
      pyqId: createdRef.id,
      status: 'approved',
      approvedAt: serverTimestamp(),
    });
  }
  batch.delete(doc(db, 'PYQSubmissions', id));
  await batch.commit();
  return { id: createdRef.id, ...publicData };
}

export async function rejectSubmission(submission) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'PYQSubmissions', submission.id));

  // New submissions have a matching audit record. Legacy submissions do not.
  if (submission.uploadAuditId) {
    batch.update(doc(db, 'PYQUploadAudit', submission.uploadAuditId), {
      status: 'rejected',
      rejectedAt: serverTimestamp(),
    });
  }

  await batch.commit();
}

export async function deletePublishedResource(id, resourceType = 'pyq') {
  const targetCollection = resourceType === 'syllabus' ? 'Syllabus' : 'PYQs';
  if (targetCollection === 'Syllabus') {
    await deleteDoc(doc(db, targetCollection, id));
    return;
  }

  const pyqRef = doc(db, 'PYQs', id);
  const pyqSnap = await getDoc(pyqRef);
  const auditId = pyqSnap.exists() ? pyqSnap.data()?.uploadAuditId : null;

  if (!auditId) {
    await deleteDoc(pyqRef);
    return;
  }

  const batch = writeBatch(db);
  batch.delete(pyqRef);
  batch.update(doc(db, 'PYQUploadAudit', auditId), {
    status: 'deleted',
    deletedAt: serverTimestamp(),
  });
  await batch.commit();
}

/**
 * Resolve Roll No. / Email -> Email string for login or password reset.
 */
async function resolveEmail(identifier) {
  const trimmed = identifier.trim();
  if (!trimmed) return { email: null, presetMeta: null };

  if (trimmed.includes('@')) {
    const lower = trimmed.toLowerCase();
    const staticMatch = Object.values(STATIC_EMAIL_MAP).find((s) => s.email === lower);
    return { email: lower, presetMeta: staticMatch || null };
  }

  if (STATIC_EMAIL_MAP[trimmed]) {
    return { email: STATIC_EMAIL_MAP[trimmed].email, presetMeta: STATIC_EMAIL_MAP[trimmed] };
  }

  const snap = await getDoc(doc(db, 'RollIndex', trimmed));
  if (snap.exists() && snap.data()?.email) {
    return { email: snap.data().email.toLowerCase(), presetMeta: null };
  }

  return { email: null, presetMeta: null };
}

/**
 * Sign in using existing Firebase Auth accounts (Admin, Teacher, Approved Contributor, or Student).
 * Preserves 100% of original CampusConnect passwords & RollIndex mappings.
 */
export async function signInUser(identifier, password) {
  try {
    const trimmed = identifier.trim();
    const { email, presetMeta } = await resolveEmail(trimmed);

    if (!email) {
      throw new Error('Roll No. not found in RollIndex. Try signing in with your registered email.');
    }

    const cred = await signInWithEmailAndPassword(auth, email, password);
    const authedEmail = (cred.user.email || email).toLowerCase();

    if (presetMeta) {
      return {
        uid: cred.user.uid,
        email: authedEmail,
        name: presetMeta.name,
        role: presetMeta.role,
      };
    }

    // 1. Check ApprovedContributors collection
    try {
      const contribSnap = await getDoc(doc(db, 'ApprovedContributors', authedEmail));
      if (contribSnap.exists()) {
        const d = contribSnap.data();
        return {
          uid: cred.user.uid,
          email: authedEmail,
          name: d.name || authedEmail.split('@')[0],
          rollNo: d.rollNo || trimmed,
          branch: d.branch || '',
          currentYear: d.currentYear || '',
          role: 'contributor',
        };
      }
    } catch {
      // ignore if collection doesn't exist
    }

    // 2. Check Teachers collection (matches original script.js)
    try {
      const tq = query(collection(db, 'Teachers'), where('email', '==', authedEmail));
      const tSnap = await getDocs(tq);
      if (!tSnap.empty) {
        const t = tSnap.docs[0].data();
        return {
          uid: cred.user.uid,
          email: authedEmail,
          name: t.name || 'Teacher',
          rollNo: String(t.roll || ''),
          role: 'teacher',
        };
      }
    } catch {
      // ignore
    }

    // 3. Check StaffEmails collection
    try {
      const staffSnap = await getDoc(doc(db, 'StaffEmails', authedEmail));
      if (staffSnap.exists()) {
        return {
          uid: cred.user.uid,
          email: authedEmail,
          name: staffSnap.data().name || authedEmail.split('@')[0],
          role: staffSnap.data().role || 'teacher',
        };
      }
    } catch {
      // ignore
    }

    // 4. Check Students collection (matches original script.js)
    try {
      const sq = query(collection(db, 'Students'), where('email', '==', authedEmail));
      const sSnap = await getDocs(sq);
      if (!sSnap.empty) {
        const s = sSnap.docs[0].data();
        await signOut(auth);
        throw new Error('Only Admin, Teachers, and approved contributors can sign in. Please request contributor access first.');
      }
    } catch {
      // ignore
    }

    await signOut(auth);
    throw new Error('This account is not registered as Admin, Teacher, or an approved contributor.');
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

/**
 * Send Firebase password reset email for a Roll No. or Email.
 */
export async function resetUserPassword(identifier) {
  try {
    const { email } = await resolveEmail(identifier);
    if (!email) {
      throw new Error('Could not find an email for this Roll No. Enter your registered email directly.');
    }
    await sendPasswordResetEmail(auth, email);
    return email;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}


/** Feedback and problem reports. Tracking IDs are random document IDs. */
export async function submitFeedback({ type, name = '', email = '', message }) {
  if (!['problem', 'suggestion', 'feedback'].includes(type)) throw new Error('Invalid feedback type.');
  const cleanMessage = String(message || '').trim();
  if (cleanMessage.length < 10 || cleanMessage.length > 2000) throw new Error('Message must be 10–2000 characters.');
  // Short, readable public reference (9 random characters; no confusing 0/O or 1/I).
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomBytes = new Uint8Array(9);
  if (type === 'problem') globalThis.crypto.getRandomValues(randomBytes);
  const trackingId = type === 'problem'
    ? 'SIET-' + Array.from(randomBytes, (byte) => alphabet[byte % alphabet.length]).join('')
    : null;
  const ref = trackingId
    ? doc(db, 'Feedback', trackingId)
    : doc(collection(db, 'Feedback'));
  await setDoc(ref, {
    type,
    name: String(name).trim().slice(0, 80),
    email: String(email).trim().toLowerCase().slice(0, 120),
    message: cleanMessage,
    status: type === 'problem' ? 'Pending' : 'Received',
    trackingId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { trackingId };
}

export async function lookupProblemReport(trackingId) {
  const id = String(trackingId || '').trim().toUpperCase();
  if (!id || id.length > 64) throw new Error('Enter a valid Tracking ID.');
  const snap = await getDoc(doc(db, 'Feedback', id));
  if (!snap.exists() || snap.data().type !== 'problem') {
    throw new Error('No problem report found for this Tracking ID.');
  }
  const data = snap.data();
  return {
    trackingId: id,
    status: data.status || 'Pending',
    message: data.statusMessage || 'Your report has been received. Thank you for helping improve the website.',
  };
}

export async function fetchFeedbackReports() {
  const snapshot = await getDocs(collection(db, 'Feedback'));
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

export async function updateProblemReportStatus(reportId, status, statusMessage = '') {
  if (!['Pending', 'In Review', 'Resolved'].includes(status)) throw new Error('Invalid problem status.');
  await updateDoc(doc(db, 'Feedback', reportId), {
    status,
    statusMessage: String(statusMessage).trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  });
}

export async function signOutModerator() {
  await signOut(auth);
}

export function subscribeAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}
