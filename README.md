# Campus Connect — SIET Nilokheri

<p align="center">
  <strong>A student-built academic resource hub for SIET Nilokheri.</strong><br />
  Find previous-year question papers, explore verified syllabus PDFs, and help build a shared academic library.
</p>

<p align="center">
  <a href="https://campus-connect-siet-nilokheri.netlify.app/">Live Website</a> ·
  <a href="https://github.com/Ankit-Bidhan/sietCampus">Source Code</a>
</p>

---

## About the Project

**Campus Connect** is an academic resource platform built for students of **State Institute of Engineering & Technology (SIET), Nilokheri**. It brings previous-year question papers (PYQs) and syllabus resources together in one place, making it easier for students to find material for their semester exams.

The platform is designed around a simple idea: useful academic resources should be easy to discover, preview, download, and share with the student community.

## Secure Cloudinary Upload Setup

Uploads use a Netlify Function to verify the Firebase ID token and authorize the account before returning a short-lived Cloudinary signature. The Cloudinary API secret is kept only in Netlify environment variables; it must never be placed in a `VITE_*` variable or committed to Git.

Configure these server-side variables in Netlify:

- `FIREBASE_PROJECT_ID`: `smart-campus-connect-siet`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_PYQ_SIGNED_PRESET`
- `CLOUDINARY_SYLLABUS_SIGNED_PRESET`
- `ALLOWED_ORIGINS`: comma-separated exact origins for any additional custom domain or local Netlify development origin.

Create two **signed** Cloudinary upload presets in the same product environment:

1. PYQ preset: allowed format `pdf`, folder `siet-study-hub/pyq`.
2. Syllabus preset: allowed format `pdf`, folder `siet-study-hub/syllabus`.

Put each preset's exact name in its matching Netlify variable. The presets must be signed, not unsigned. The backend signs the preset name and fixed folder so the browser cannot request a different preset or upload destination.

The app enforces the 1 MB PYQ and 5 MB syllabus limits in the browser. Cloudinary upload presets do **not** support per-preset file-size limits, so these client-side limits are not a server-enforced security boundary. Cloudinary account-level usage limits remain the server-side maximum. See the [Cloudinary upload preset documentation](https://cloudinary.com/documentation/upload_presets).

The example variable names are listed in `.env.example`. Never commit real credentials. After setting Netlify variables, redeploy the site so the function receives them.

## Features

### For Students
- **Search PYQs:** Find papers by subject name, subject code, semester, branch, year, or contributor.
- **Filter resources:** Combine semester, branch, and exam-year filters to narrow down results.
- **Multiple browsing layouts:** Switch between subject-grouped and list views.
- **PDF preview:** Preview a question paper before downloading it.
- **Bookmarks:** Save important papers for quick revision. Bookmarks are stored locally in the browser.
- **Syllabus browser:** Browse the syllabus section and access admin-published syllabus PDFs.
- **No account required for browsing:** Public PYQs and published syllabus resources can be accessed without signing in.

### Community Contributions
- **Contributor applications:** Students can apply to become approved contributors by submitting their details.
- **Controlled uploads:** Only approved contributors and authorized staff can publish or submit PYQ resources.
- **Contributor dashboard:** Contributors can review their upload history and submission status.
- **Upload validation:** PDF-only uploads; PYQs are limited to 1 MB and official syllabus PDFs to 5 MB in the browser.
- **Review workflow:** Contributor submissions can be reviewed by authorized staff before publication.

### Admin & Moderator Tools
- Review and approve or reject contributor applications.
- Manage approved contributors and revoke contributor access.
- Review pending PYQ submissions and publish approved resources.
- Manage published PYQ and syllabus resources.
- View private upload-audit details for accountability while keeping uploader identity separate from public PYQ records.
- Admin and teacher access is handled through Firebase Authentication and role-based Firestore rules.

## Tech Stack

| Area | Technologies |
| --- | --- |
| Frontend | React, JavaScript, Tailwind CSS |
| Build Tool | Vite |
| Backend & Database | Firebase Authentication, Cloud Firestore |
| PDF Storage | Cloudinary |
| Icons | Lucide React |
| Hosting | Netlify |
| Version Control | Git & GitHub |

## Project Structure

```text
sietCampus/
├── public/                 # Static assets
├── src/
│   ├── components/         # UI components and dashboards
│   ├── data/               # Academic data
│   ├── lib/                # Firebase and service logic
│   ├── utils/              # Academic helpers and utilities
│   ├── App.jsx             # Main application
│   └── main.jsx            # React entry point
├── firestore.rules         # Firestore security rules
├── netlify.toml            # Netlify build configuration
├── package.json
└── vite.config.js
```

## Run Locally

### Prerequisites
- Node.js (LTS recommended)
- npm
- Access to the configured Firebase and Cloudinary projects if you want to test backend and upload features.

### Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/Ankit-Bidhan/sietCampus.git
   cd sietCampus
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open the local URL printed by Vite in your terminal.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint |

## Configuration

The application uses Firebase for authentication and Firestore data, and Cloudinary for PDF storage. The current Firebase project configuration and Cloudinary upload defaults are defined in `src/lib/firebase.js`.

For a separate deployment or development environment, the following Vite environment variables can be supplied in a local `.env` file:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

VITE_CLOUDINARY_CLOUD_NAME=
VITE_CLOUDINARY_UPLOAD_PRESET=
```

Do not commit private credentials, service-account files, or admin secrets. Configure Firebase Authentication, Firestore security rules, and the Cloudinary upload settings in their respective dashboards before using a separate backend project.

## Deployment

The project is configured for Netlify:
- Build command: `npm run build`
- Publish directory: `dist`

The Netlify configuration is maintained in `netlify.toml`.

## Contributing

Suggestions, bug reports, and improvements are welcome.

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-change`.
3. Make and test your changes.
4. Run `npm run build` before submitting.
5. Open a pull request with a clear description of the change.

Please avoid committing Firebase credentials, private student information, or uploaded academic documents without permission.

## Maintainer

**Ankit Bidhan**  
GitHub: [@Ankit-Bidhan](https://github.com/Ankit-Bidhan)

---

<p align="center">
  Built with care for the SIET Nilokheri student community.
</p>
