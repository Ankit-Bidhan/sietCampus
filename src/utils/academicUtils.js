export const BRANCHES = [
  { value: 'CSE', label: 'CSE', fullName: 'Computer Science & Engineering', short: 'CSE' },
  { value: 'CSE_AIML', label: 'CSE (AI & ML)', fullName: 'CSE (Artificial Intelligence & ML)', short: 'AI & ML' },
  { value: 'ECE', label: 'ECE', fullName: 'Electronics & Communication Engg.', short: 'ECE' },
  { value: 'CIVIL', label: 'Civil', fullName: 'Civil Engineering', short: 'Civil' },
  { value: 'MECHANICAL', label: 'Mechanical', fullName: 'Mechanical Engineering', short: 'Mech' },
  { value: 'ELECTRICAL', label: 'Electrical', fullName: 'Electrical Engineering', short: 'EE' },
];

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export const EXAM_YEARS = [2026, 2025, 2024, 2023, 2022, 2021];

export const PAPER_TAGS = ['Regular', 'Reappear', 'Set A', 'Set B', 'Mid-Sem', 'Sample / Notes'];

export function getBranchLabel(value) {
  if (!value) return 'Common (All Branches)';
  const found = BRANCHES.find((b) => b.value === value);
  return found ? found.label : value;
}

/**
 * Clean up common display inconsistencies from legacy uploads without altering searchability.
 */
export function normalizeSubjectName(raw = '') {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Unknown Subject';

  const typoFixes = {
    'principals of programming languages': 'Principles of Programming Languages',
    'integral transforms & numerical techniques': 'Integral Transforms & Numerical Techniques',
    'integral transform & numerical techniques': 'Integral Transforms & Numerical Techniques',
    'english for technical writing': 'English for Technical Writing',
    'programming for problem solving': 'Programming for Problem Solving',
  };

  const lower = trimmed.toLowerCase();
  if (typoFixes[lower]) return typoFixes[lower];

  // Fix ALL-CAPS legacy titles
  if (trimmed === trimmed.toUpperCase() && trimmed.length > 5) {
    return trimmed
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  return trimmed;
}

/**
 * Resolve effective branch for a PYQ/Syllabus item.
 * Legacy Sem 3+ papers without a `branch` field belong to CSE (matching original script.js logic).
 */
export function getEffectiveBranch(item) {
  if (Number(item.sem) <= 2) return null;
  return item.branch || 'CSE';
}

/**
 * Build Google Docs Viewer URL for reliable in-browser PDF preview across desktop & mobile.
 */
export function getPdfPreviewUrl(url) {
  if (!url) return '';
  return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;
}

/**
 * Build a forced-download Cloudinary URL when possible, falling back to the raw URL.
 */
export function getDownloadUrl(url, filename = 'document.pdf') {
  if (!url) return '#';
  if (url.includes('res.cloudinary.com') && url.includes('/raw/upload/')) {
    const safeName = filename.replace(/[^a-zA-Z0-9_-]/g, '_');
    return url.replace('/raw/upload/', `/raw/upload/fl_attachment:${safeName}/`);
  }
  return url;
}

/**
 * Group matching PYQ papers by normalized subject + semester + branch so duplicate-year
 * uploads show cleanly as chips inside one subject card instead of cluttered rows.
 */
export function groupPapersBySubject(papers) {
  const map = new Map();

  for (const paper of papers) {
    const cleanSubject = normalizeSubjectName(paper.subject);
    const effBranch = getEffectiveBranch(paper);
    const key = `${paper.sem}__${effBranch || 'COMMON'}__${cleanSubject.toLowerCase()}`;

    if (!map.has(key)) {
      map.set(key, {
        key,
        subject: cleanSubject,
        sem: Number(paper.sem),
        branch: effBranch,
        papers: [],
      });
    }

    map.get(key).papers.push({
      ...paper,
      displaySubject: cleanSubject,
      effectiveBranch: effBranch,
    });
  }

  // Sort papers inside each subject newest-first, and distinguish same-year duplicates
  for (const group of map.values()) {
    group.papers.sort((a, b) => Number(b.year || 0) - Number(a.year || 0));

    const yearCounts = {};
    for (const p of group.papers) {
      const y = p.year || 'N/A';
      yearCounts[y] = (yearCounts[y] || 0) + 1;
    }

    const yearSeen = {};
    group.papers = group.papers.map((p) => {
      const y = p.year || 'N/A';
      if (p.paperTag) return { ...p, variantLabel: p.paperTag };
      if (yearCounts[y] > 1) {
        yearSeen[y] = (yearSeen[y] || 0) + 1;
        return { ...p, variantLabel: `Set ${yearSeen[y]}` };
      }
      return { ...p, variantLabel: null };
    });
  }

  return Array.from(map.values()).sort((a, b) => a.subject.localeCompare(b.subject));
}
