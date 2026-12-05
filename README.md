# Campus Connect — SIET Nilokheri (PYQ & Syllabus Hub)

A fast, student-focused React + Vite + Tailwind CSS rebuild of **Campus Connect** for the **State Institute of Engineering & Technology (SIET), Nilokheri** (affiliated to Kurukshetra University).

## What's New in This Rebuild
- **Migrated Live Data:** Connects directly to the existing `smart-campus-connect-siet` Firestore `PYQs` collection and Cloudinary (`dhdxrb98h` / `pyq_upload`) PDF storage.
- **Instant Search & Smart Filters:** Search across subject name, code, branch, semester, year, and contributor. Year and Branch filters work independently or together without dead-ends.
- **Subject-Grouped View & List View:** Duplicate same-year papers are cleanly labeled (`Set 1`, `Set 2`, or `Regular` / `Reappear` tags) and grouped per subject.
- **Inline PDF Preview & Exam Bookmarks:** Preview PDFs in-app before downloading, and bookmark papers locally for exam revision.
- **Dedicated KUK Syllabus Browser:** Includes structured 4-unit syllabus summaries with subject codes, credits, and matching PYQ quick-links, merged with live uploaded syllabus PDFs.
- **Community Contribution Flow + Coverage Matrix:** Colleagues can upload PDFs to Cloudinary with real progress tracking and see which semesters/branches need papers most.
- **Built-in Moderator Queue:** Sign in with your existing Firebase Auth Admin/Teacher credentials (`13141516`, `123456789`, or email) to publish directly or approve pending submissions.

## Local Development
```bash
npm install
npm run dev
```

## Production Build & Netlify Deploy
```bash
npm run build
```
Netlify configuration is included in `netlify.toml` (`npm run build` → `dist`).

## Optional Firestore Security Rules (for Community Contributions & Syllabus)
To allow students to submit to `PYQSubmissions` without logging in, and allow public reading of `Syllabus`, add rules like:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /PYQs/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /Syllabus/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /PYQSubmissions/{docId} {
      allow create: if true;
      allow read, update, delete: if request.auth != null;
    }
  }
}
```
