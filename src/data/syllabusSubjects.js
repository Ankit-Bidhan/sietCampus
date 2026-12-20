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
      'Computer Organization & Architecture',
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
      'Electrical Machine-I',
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
  5: {
    ELECTRICAL: [
      'Control System',
      'Electrical Drives',
      'Electrical Energy Conservation and Auditing',
      'Microprocessor and Microcontroller',
      'Power System-I',
      'Innovation, Startups and Entrepreneurship',
    ],
    CSE: [
      'Web and Internet Technology',
      'Introduction to Database System',
      'Machine Learning',
      'Software Engineering',
      'Innovation, Startups and Entrepreneurship',
    ],
    CSE_AIML: [
      'Web and Internet Technology',
      'Interactive Computer Graphics',
      'Advance Machine Learning',
      'Operating Systems',
      'Open Elective-II — Digital Electronics',
      'Open Elective-II — Innovation, Start-ups and Entrepreneurship',
      'Open Elective-II — Bioinformatics & Computational Biology',
    ],
  },
  6: {
    CSE: [
      'Computer Networks',
      'Big Data Analytics and Visualization',
      'Operating Systems',
      'Program Elective-I — Android and Mobile App Development',
      'Program Elective-I — Deep Learning',
      'Program Elective-I — Natural Language Processing',
      'Program Elective-II — Automata Theory',
      'Program Elective-II — Compiler Design',
      'Program Elective-II — Mobile Sensor Networks',
    ],
    ELECTRICAL: [
      'Electrical materials',
      'Power Electronics',
      'Power System-II',
      'Power System Protection and Relaying',
      'Program Elective-I — Electrical Machine Design',
      'Program Elective-I — Power Management',
      'Program Elective-I — Signals and Systems',
      'Program Elective-I — Soft Computing',
      'Program Elective-II — Computer Networks',
      'Program Elective-II — Electromagnetic Theory',
      'Program Elective-II — High Voltage Engineering and FACTS Devices',
      'Program Elective-II — VLSI Circuits',
    ],
    CSE_AIML: [
      'Computer Networks',
      'Big Data Analytics',
      'Optimization Techniques in Machine Learning',
      'Professional Elective-I — Android and Mobile App Development',
      'Professional Elective-I — Data and Visual Analytics in AI',
      'Professional Elective-I — Natural Language Processing',
      'Professional Elective-II — Image and Video Processing',
      'Professional Elective-II — Deep Learning',
      'Professional Elective-II — Data Mining',
    ],
  },
};

export function getSyllabusSubjects(semester, branch) {
  const semesterSubjects = SYLLABUS_SUBJECTS[Number(semester)];
  if (!semesterSubjects) return [];
  return semesterSubjects.COMMON || semesterSubjects[branch] || [];
}
