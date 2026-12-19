// Canonical subject names used by the Admin-only syllabus upload dropdown.
// Semester 1 and 2 are common; Semester 3 onwards is branch-specific.
export const SYLLABUS_SUBJECTS = {
  1: {
    COMMON: [
      'Programming for Problem Solving',
      'Semiconductor Physics',
      'Mathematics-I',
      'Universal Human Values',
      'English for Technical Writing',
    ],
  },
  2: {
    COMMON: [
      'Mathematics-II',
      'Basic Electrical and Electronics Engineering',
      'Biology',
      'Engineering Graphics and Design',
      'Engineering Chemistry',
    ],
  },
  3: {
    CSE: [
      'Data Structures and Algorithms',
      'Object Oriented Programming',
      'IT Workshop (Python)',
      'Probability and Statistics',
      'Computer Organization and Architecture',
      'Organizational Behaviour',
    ],
    CSE_AIML: [
      'Artificial Intelligence',
      'Data Structures',
      'IT Workshop (Python)',
      'Modern Computer Architecture',
      'Object Oriented Programming',
      'Mathematical Concepts for AI',
    ],
    ECE: [
      'Analog Communication',
      'Digital Electronics',
      'Electronic Device',
      'Integral Transforms & Numerical Techniques',
      'Signal & System',
      'Network Theory',
    ],
    ELECTRICAL: [
      'Analog and Digital Electronics',
      'Data Structures and Algorithms',
      'Computer Organization and Architecture',
      'Electric Power Generation',
      'Electric Machine-I',
      'Intellectual Property Rights and Regulatory',
    ],
  },
};

export function getSyllabusSubjects(semester, branch) {
  const semesterSubjects = SYLLABUS_SUBJECTS[Number(semester)];
  if (!semesterSubjects) return [];
  return semesterSubjects.COMMON || semesterSubjects[branch] || [];
}
