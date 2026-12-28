// Single source of truth for seed data. Accounts and passwords live in seed.js and are unchanged.
// Students are keyed by the part of the email before @talentmatch.com.
// githubStats are fixed snapshots so scores never drift; contribution counts are sample values.
const gh = (repoCount, contributions, topLanguages) => ({ repoCount, contributions, topLanguages });

const students = {
  'ashutosh.m': { name: 'Ashutosh M', githubUsername: 'Ashutosh-ves', availability: 'Internship',
    skills: ['JavaScript', 'HTML', 'CSS', 'React', 'Node.js', 'Tailwind CSS', 'Python', 'Django', 'FastAPI', 'Git'],
    interests: ['Full-Stack Development', 'Open Source', 'Applied AI'],
    githubStats: gh(12, 148, ['JavaScript', 'HTML', 'Python', 'Jupyter Notebook', 'Java']) },
  'shivam.m': { name: 'Shivam M', githubUsername: 'Thetwobraincells', availability: 'Internship',
    skills: ['JavaScript', 'TypeScript', 'Node.js', 'Express', 'MongoDB', 'Go', 'Docker', 'Git'],
    interests: ['Backend Engineering', 'Distributed Systems'],
    githubStats: gh(11, 112, ['JavaScript', 'TypeScript', 'Go', 'Dart']) },
  'shivam.k': { name: 'Shivam K', githubUsername: 'ShivammKshirsagar', availability: 'Contract',
    skills: ['Rust', 'TypeScript', 'JavaScript', 'Python', 'React', 'Git'],
    interests: ['Systems Programming', 'Developer Tooling'],
    githubStats: gh(9, 87, ['JavaScript', 'Rust', 'TypeScript', 'Python']) },
  'maanas.c': { name: 'Maanas C', githubUsername: 'MVC2408', availability: 'Internship',
    skills: ['Python', 'SQL', 'Pandas', 'FastAPI', 'Git'],
    interests: ['Data Engineering', 'Machine Learning'],
    githubStats: gh(2, 34, ['Python']) },
  'swayam.m': { name: 'Swayam M', githubUsername: 'swayammankar', availability: 'Full-time',
    skills: ['Java', 'C', 'Python', 'SQL', 'Git'],
    interests: ['Backend Engineering', 'Databases'],
    githubStats: gh(6, 58, ['Python', 'Java', 'C']) },
};

// All owned by recruiter.approved@ (Priya Nair, Nexus Tech Global).
const openings = {
  frontend: { title: 'Frontend Developer Intern', status: 'active', availabilityNeeds: 'Internship', daysAgo: 21,
    requiredSkills: ['React', 'JavaScript', 'Tailwind CSS', 'HTML'],
    description: 'Build accessible, responsive interfaces in React and Tailwind CSS alongside our design team. You will ship features behind reviews and own small UI components end to end.' },
  backend: { title: 'Backend Developer Intern', status: 'active', availabilityNeeds: 'Internship', daysAgo: 18,
    requiredSkills: ['Python', 'JavaScript', 'Node.js', 'Docker'],
    description: 'Develop REST APIs and containerised services with Node.js and Python. You will write tests, profile slow queries and help with deployments.' },
  fullstack: { title: 'Full-Stack Developer', status: 'active', availabilityNeeds: 'Full-time', daysAgo: 14,
    requiredSkills: ['TypeScript', 'React', 'Node.js', 'MongoDB'],
    description: 'Own features across a TypeScript codebase, from MongoDB schemas to React screens. Suited to someone who has shipped a complete project.' },
  data: { title: 'Data Engineering Intern', status: 'active', availabilityNeeds: 'Internship', daysAgo: 10,
    requiredSkills: ['Python', 'SQL', 'Pandas', 'Docker'],
    description: 'Build and monitor data pipelines that feed our reporting. You will clean datasets, model tables and automate recurring jobs.' },
  tooling: { title: 'Systems Tooling Engineer', status: 'active', availabilityNeeds: 'Contract', daysAgo: 6,
    requiredSkills: ['Rust', 'Go', 'Git', 'Docker'],
    description: 'A three month contract to speed up our internal command line tools. You will profile, rewrite hot paths and document what changed.' },
  oss: { title: 'Open-Source Contributor: Developer Tooling', status: 'draft', availabilityNeeds: 'Part-time', daysAgo: 3,
    requiredSkills: ['TypeScript', 'Python', 'Git'],
    description: 'Maintain CLI utilities and SDKs, triage community issues and improve documentation and CI workflows.' },
  java: { title: 'Java Backend Trainee', status: 'closed', availabilityNeeds: 'Full-time', daysAgo: 45,
    requiredSkills: ['Java', 'SQL', 'Git'],
    description: 'A trainee role on our billing services. Applications are closed.' },
};

// core = accounts + profiles + openings. Everything below is added by --demo only.
// Shivam K has no applications so he can apply live in a demo.
// messages: [fromRecruiter, text]
const applications = [
  { student: 'ashutosh.m', opening: 'frontend', status: 'shortlisted', daysAgo: 5, messages: [
    [true, 'Hi Ashutosh, thank you for applying. Your React projects on GitHub stood out.'],
    [false, 'Thank you, Priya. I would be glad to talk through them.'],
    [true, 'Would a 30 minute call on Thursday afternoon work?'],
    [false, 'Thursday afternoon works for me.']] },
  { student: 'ashutosh.m', opening: 'fullstack', status: 'rejected', daysAgo: 12 },
  { student: 'ashutosh.m', opening: 'backend', status: 'applied', daysAgo: 2 },
  { student: 'shivam.m', opening: 'backend', status: 'accepted', daysAgo: 11, messages: [
    [true, 'Hi Shivam, we would like to offer you the backend internship.'],
    [false, 'That is great news. I am happy to accept.'],
    [true, 'Welcome aboard. I will send the joining details this week.']] },
  { student: 'shivam.m', opening: 'fullstack', status: 'applied', daysAgo: 1 },
  { student: 'maanas.c', opening: 'data', status: 'shortlisted', daysAgo: 4, messages: [
    [true, 'Hi Maanas, could you share a pipeline you have built?'],
    [false, 'Sure, I will walk you through my latest one.']] },
  { student: 'maanas.c', opening: 'backend', status: 'applied', daysAgo: 3 },
  { student: 'swayam.m', opening: 'frontend', status: 'rejected', daysAgo: 8 },
  { student: 'swayam.m', opening: 'java', status: 'accepted', daysAgo: 30, messages: [
    [true, 'Hi Swayam, congratulations. The trainee role is yours.'],
    [false, 'Thank you. Looking forward to starting.']] },
];

module.exports = { students, openings, applications };
