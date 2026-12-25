import { createHash, createVerify } from 'node:crypto';

const ADMIN_EMAIL = 'ankitbidhanjaat@gmail.com';
const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;
let signingCertificates;
let certificateExpiry = 0;

async function getSigningCertificates() {
  if (signingCertificates && Date.now() < certificateExpiry) return signingCertificates;
  const response = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
  if (!response.ok) throw new Error('Unable to retrieve Firebase token certificates.');
  signingCertificates = await response.json();
  certificateExpiry = Date.now() + 50 * 60 * 1000;
  return signingCertificates;
}

async function verifyFirebaseToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid Firebase token.');
  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
  const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Unsupported token signature.');
  const certificates = await getSigningCertificates();
  const certificate = certificates[header.kid];
  if (!certificate) throw new Error('Unknown Firebase signing key.');
  const verifier = createVerify('RSA-SHA256');
  verifier.update(parts[0] + '.' + parts[1]);
  verifier.end();
  if (!verifier.verify(certificate, Buffer.from(parts[2], 'base64url'))) throw new Error('Invalid Firebase token signature.');

  const now = Math.floor(Date.now() / 1000);
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId || claims.aud !== projectId ||
      claims.iss !== `https://securetoken.google.com/${projectId}` ||
      !claims.sub || claims.sub.length > 128 ||
      !Number.isInteger(claims.exp) || claims.exp <= now ||
      !Number.isInteger(claims.iat) || claims.iat > now ||
      (Number.isInteger(claims.nbf) && claims.nbf > now) ||
      !Number.isInteger(claims.auth_time) || claims.auth_time > now) {
    throw new Error('Expired or invalid Firebase token.');
  }
  if (typeof claims.email !== 'string') throw new Error('Firebase account email is missing.');
  return claims;
}

async function firestoreDocument(collection, email, token) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${encodeURIComponent(email)}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (response.status === 404) return false;
  if (!response.ok) throw new Error('Could not verify upload permissions.');
  return true;
}

function signatureFor(params) {
  const canonical = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join('&');
  return createHash('sha1').update(canonical + API_SECRET).digest('hex');
}

function allowedOrigins() {
  return [process.env.URL, process.env.DEPLOY_PRIME_URL, ...(process.env.ALLOWED_ORIGINS || '').split(',')]
    .filter(Boolean).map((value) => value.trim().replace(/\/$/, ''));
}

export default async (req) => {
  const origin = req.headers.get('origin') || '';
  const allowed = allowedOrigins();
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Vary': 'Origin' };
  if (allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;

  if (req.method === 'OPTIONS') {
    if (!allowed.includes(origin)) return new Response(null, { status: 403, headers });
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
    return new Response(null, { status: 204, headers });
  }
  if (!allowed.includes(origin)) return new Response(JSON.stringify({ error: 'Origin not allowed.' }), { status: 403, headers });
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Method not allowed.' }), { status: 405, headers });
  if (!(req.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
    return new Response(JSON.stringify({ error: 'Content-Type must be application/json.' }), { status: 415, headers });
  }
  const contentLength = Number(req.headers.get('content-length') || 0);
  if (contentLength > 2048) {
    return new Response(JSON.stringify({ error: 'Request is too large.' }), { status: 413, headers });
  }

  try {
    if (!CLOUD_NAME || !API_KEY || !API_SECRET || !process.env.FIREBASE_PROJECT_ID) {
      throw new Error('Server upload configuration is incomplete.');
    }
    const authorization = req.headers.get('authorization') || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token) return new Response(JSON.stringify({ error: 'Sign in is required.' }), { status: 401, headers });

    const claims = await verifyFirebaseToken(token);
    const email = claims.email.toLowerCase();
    let body;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON request.' }), { status: 400, headers });
    }
    const resourceType = body?.resourceType;
    if (!['pyq', 'syllabus'].includes(resourceType)) {
      return new Response(JSON.stringify({ error: 'Invalid resource type.' }), { status: 400, headers });
    }

    const isAdmin = email === ADMIN_EMAIL;
    const isContributor = isAdmin ? false : await firestoreDocument('ApprovedContributors', email, token);

    if (resourceType === 'syllabus' && !isAdmin) {
      return new Response(JSON.stringify({ error: 'Only Admin can upload official syllabus PDFs.' }), { status: 403, headers });
    }
    if (resourceType === 'pyq' && !isAdmin && !isContributor) {
      return new Response(JSON.stringify({ error: 'Your account is not approved to upload PYQs.' }), { status: 403, headers });
    }

    const preset = resourceType === 'syllabus'
      ? process.env.CLOUDINARY_SYLLABUS_SIGNED_PRESET
      : process.env.CLOUDINARY_PYQ_SIGNED_PRESET;
    if (!preset) throw new Error('Signed Cloudinary presets are not configured.');

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = resourceType === 'syllabus' ? 'siet-study-hub/syllabus' : 'siet-study-hub/pyq';
    const params = { folder, timestamp, upload_preset: preset };
    return new Response(JSON.stringify({
      cloudName: CLOUD_NAME, apiKey: API_KEY, timestamp, folder,
      uploadPreset: preset, signature: signatureFor(params), resourceType: 'raw',
    }), { status: 200, headers });
  } catch (error) {
    console.error('[cloudinary-signature]', error);
    return new Response(JSON.stringify({ error: 'Could not authorize this upload. Please try again.' }), { status: 500, headers });
  }
};
