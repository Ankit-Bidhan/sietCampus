import { createHash } from 'node:crypto';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const ADMIN_EMAIL = 'ankitbidhanjaat@gmail.com';
const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!encoded) throw new Error('Firebase server credentials are not configured.');
  const serviceAccount = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
  return initializeApp({ credential: cert(serviceAccount) });
}

function signatureFor(params) {
  const canonical = Object.keys(params).sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1').update(canonical + API_SECRET).digest('hex');
}

function allowedOrigins() {
  return [process.env.URL, process.env.DEPLOY_PRIME_URL, ...(process.env.ALLOWED_ORIGINS || '').split(',')]
    .filter(Boolean).map((value) => value.trim().replace(/\/$/, ''));
}

export default async (req) => {
  const origin = req.headers.get('origin') || '';
  const allowed = allowedOrigins();
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : 'null',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Vary': 'Origin',
    }});
  }

  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Vary': 'Origin' };
  if (!allowed.includes(origin)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed.' }), { status: 403, headers });
  }
  headers['Access-Control-Allow-Origin'] = origin;

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed.' }), { status: 405, headers });
  }

  try {
    if (!CLOUD_NAME || !API_KEY || !API_SECRET) {
      throw new Error('Cloudinary server credentials are not configured.');
    }
    const authHeader = req.headers.get('authorization') || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!idToken) return new Response(JSON.stringify({ error: 'Sign in is required.' }), { status: 401, headers });

    const app = getAdminApp();
    const decoded = await getAuth(app).verifyIdToken(idToken);
    const email = (decoded.email || '').toLowerCase();
    if (!email || !decoded.email_verified) {
      return new Response(JSON.stringify({ error: 'A verified Firebase account is required.' }), { status: 403, headers });
    }

    const db = getFirestore(app);
    const isAdmin = email === ADMIN_EMAIL;
    const [contributorSnap, staffSnap] = await Promise.all([
      db.collection('ApprovedContributors').doc(email).get(),
      db.collection('StaffEmails').doc(email).get(),
    ]);
    const staffRole = staffSnap.exists ? (staffSnap.data()?.role || 'teacher') : '';
    const isStaff = isAdmin || staffSnap.exists;
    const isContributor = contributorSnap.exists;

    const body = await req.json();
    const resourceType = body?.resourceType;
    if (!['pyq', 'syllabus'].includes(resourceType)) {
      return new Response(JSON.stringify({ error: 'Invalid resource type.' }), { status: 400, headers });
    }
    if (resourceType === 'syllabus' && !isAdmin) {
      return new Response(JSON.stringify({ error: 'Only Admin can upload official syllabus PDFs.' }), { status: 403, headers });
    }
    if (resourceType === 'pyq' && !isStaff && !isContributor) {
      return new Response(JSON.stringify({ error: 'Your account is not approved to upload PYQs.' }), { status: 403, headers });
    }

    const preset = resourceType === 'syllabus'
      ? process.env.CLOUDINARY_SYLLABUS_SIGNED_PRESET
      : process.env.CLOUDINARY_PYQ_SIGNED_PRESET;
    if (!preset) throw new Error('The signed Cloudinary upload presets are not configured.');

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = resourceType === 'syllabus' ? 'siet-study-hub/syllabus' : 'siet-study-hub/pyq';
    const params = { folder, timestamp, upload_preset: preset };
    return new Response(JSON.stringify({
      cloudName: CLOUD_NAME,
      apiKey: API_KEY,
      timestamp,
      folder,
      uploadPreset: preset,
      signature: signatureFor(params),
      resourceType: 'raw',
    }), { status: 200, headers });
  } catch (error) {
    console.error('[cloudinary-signature]', error);
    return new Response(JSON.stringify({ error: 'Could not authorize this upload. Please try again.' }), { status: 500, headers });
  }
};
