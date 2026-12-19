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
  4: {
    CSE: [
      'Advanced Programming (Java)',
      'Design and Analysis of Algorithms',
      'Digital Electronics',
      'Environmental Studies',
      'Intellectual Property Rights (IPR) & Regulatory',
      'Principles of Programming Languages',
    ],
    CSE_AIML: [
      'Data Base System',
      'Design and Analysis of Algorithms',
      'Environmental Studies',
      'Internet of Things',
      'Introduction to Machine Learning',
      'Open Elective-I — Cyber Law and Ethics',
      'Open Elective-I — International and Corporate Law',
      'Open Elective-I — Intellectual Property Rights (IPR) & Regulatory',
    ],
    ECE: [
      'Advanced Microprocessors and Interfacing',
      'Analog Circuits',
      'Electromagnetic Waves',
      'Innovation, Startups and Entrepreneurship',
      'Verilog HDL',
    ],
    ELECTRICAL: [
      'Electrical Machine-II',
      'Electrical Measurement and Instrumentation',
      'Mathematics-III',
      'Network Analysis and Synthesis',
      'Object Oriented Programming',
      'Elective — Intellectual Property Rights (IPR) & Regulatory',
      'Elective — Organizational Behaviour',
    ],
  },
};

export function getSyllabusSubjects(semester, branch) {
  const semesterSubjects = SYLLABUS_SUBJECTS[Number(semester)];
  if (!semesterSubjects) return [];
  return semesterSubjects.COMMON || semesterSubjects[branch] || [];
}
