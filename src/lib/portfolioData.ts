export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  category: string;
  year: string;
  description: string;
  contribution?: string;
  technologies: string[];
  repoUrl?: string;
  liveUrl?: string;
  hasLivePreview?: boolean;
  isConcept?: boolean;
  conceptDetails?: string[];
  visualType: 'hirelink' | 'foodexpress' | 'roomsync' | 'atelier' | 'cheryl-portfolio';
}

export interface SkillCategory {
  id: string;
  title: string;
  items: string[];
}

export interface TimelineEntry {
  id: string;
  type: 'experience' | 'education' | 'certification';
  organization: string;
  role: string;
  period: string;
  duration?: string;
  location?: string;
  summary?: string;
  highlights?: string[];
}

export const PROFILE = {
  name: 'Anthony Okpuruka',
  monogram: 'AO',
  logoPath: '/assets/aistudio/image_ae1d38a1.png',
  role: 'Software Engineer',
  location: 'Lagos, Nigeria',
  university: 'Pan-Atlantic University',
  degree: 'BSc Software Engineering',
  graduation: 'Expected 2028',
  email: 'anthonyokpuruka999@gmail.com',
  phoneDisplay: '+234 707 942 9105',
  phoneHref: '+2347079429105',
  linkedin: 'https://www.linkedin.com/in/anthony-okpuruka/',
  github: 'https://github.com/Anthony-Okpuruka',
  cvPath: '/assets/aistudio/Anthony_Okpuruka_CV_a9b51b56.pdf',
  cvDownloadName: 'Anthony_Okpuruka_CV.pdf',
  availability: 'Open to internships & software engineering opportunities',
};

export const INTERESTS = [
  'Software development',
  'Full-stack web development',
  'Software architecture',
  'Interactive digital experiences',
  'Problem-solving',
  'Technology-driven innovation',
];

export const COURSEWORK = [
  'Data Structures and Algorithms',
  'Object-Oriented Analysis and Design',
  'Software Architecture and Design',
  'Operating Systems',
  'Compiler Construction',
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'hirelink',
    index: '01',
    title: 'HireLink',
    subtitle: 'Full-Stack Job Board',
    category: 'Team Project',
    year: '2026',
    description:
      'A team-built job board connecting employers and job seekers across a full-stack Next.js and Express architecture backed by PostgreSQL.',
    contribution:
      'Built the About page and the shared navigation bar and footer components in the Next.js frontend.',
    technologies: ['Next.js', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL'],
    repoUrl: 'https://github.com/Faweezee/HireLink',
    liveUrl: 'https://hire-link-eta.vercel.app/',
    hasLivePreview: true,
    visualType: 'hirelink',
  },
  {
    id: 'foodexpress',
    index: '02',
    title: 'FoodExpress',
    subtitle: 'Food Delivery and Logistics Prototype',
    category: 'Academic OOAD Project',
    year: '2026',
    description:
      'An academic Object-Oriented Analysis and Design prototype featuring dedicated customer, kitchen, and driver views. Models order state transitions, driver dispatch logic, and object-oriented payment classes for card, mobile money, and wallet workflows.',
    technologies: ['React', 'TypeScript', 'Object-Oriented Design'],
    repoUrl: 'https://github.com/Anthony-Okpuruka/FoodExpress',
    visualType: 'foodexpress',
  },
  {
    id: 'pau-roomsync',
    index: '03',
    title: 'PAU RoomSync',
    subtitle: 'Classroom Availability and Booking Concept',
    category: 'Live Concept',
    year: '2026',
    description:
      'A university-focused classroom scheduling concept for Pan-Atlantic University featuring availability searches, date and time filtering, capacity filtering, classroom booking, conflict detection, and notifications.',
    technologies: ['System Design', 'Scheduling Logic', 'Conflict Detection', 'Notifications'],
    liveUrl: 'https://pau-roomsync-v2.vercel.app/',
    hasLivePreview: true,
    isConcept: true,
    conceptDetails: [
      'Availability searches across campus rooms',
      'Date and time window filtering',
      'Seating capacity filtering for lectures and group sessions',
      'Structured classroom booking workflow',
      'Automated conflict detection to prevent double bookings',
      'Status and booking notifications',
    ],
    visualType: 'roomsync',
  },
  {
    id: 'atelier',
    index: '04',
    title: 'ATELIER',
    subtitle: 'Contemporary African Fashion E-Commerce Platform',
    category: 'Live Storefront',
    year: '2026',
    description:
      'The official digital storefront for ATELIER, an independent fashion brand catering to both men and women. Designed to bring modern African streetwear and contemporary fashion to a wider audience through curated clothing collections, everyday essentials, and statement pieces inspired by African creativity, culture, and individuality.',
    technologies: ['E-Commerce', 'Digital Storefront', 'Curated Collections', 'Web Application'],
    liveUrl: 'https://atelier-lime-gamma.vercel.app/',
    hasLivePreview: true,
    visualType: 'atelier',
  },
  {
    id: 'cheryl-portfolio',
    index: '05',
    title: 'Cheryl Okpuruka Portfolio',
    subtitle: 'Client Portfolio — Law Graduate & Legal Research',
    category: 'Client Project',
    year: '2026',
    description:
      'A bespoke editorial client portfolio designed and built for Cheryl Ifunanya Okpuruka, an LL.B. Law graduate specialising in legal research, documentation, administrative support, and legal technology. Crafted with refined typographic hierarchy, structured profile sections, and responsive web architecture.',
    technologies: [
      'Client Portfolio',
      'Editorial UI',
      'Responsive Web Design',
      'SEO & Structured Data',
    ],
    liveUrl: 'https://cheryl-s-portfolio.vercel.app/',
    hasLivePreview: true,
    visualType: 'cheryl-portfolio',
  },
];

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'programming',
    title: 'Programming',
    items: ['JavaScript', 'TypeScript', 'Python', 'C++', 'Rust'],
  },
  {
    id: 'web-development',
    title: 'Web Development',
    items: ['HTML', 'CSS', 'React.js', 'Next.js', 'Node.js'],
  },
  {
    id: 'concepts',
    title: 'Concepts',
    items: [
      'Object-Oriented Programming',
      'Data Structures and Algorithms',
      'Software Design',
      'Frontend Development',
      'Backend Development',
      'Cybersecurity Fundamentals',
    ],
  },
  {
    id: 'tools',
    title: 'Tools',
    items: ['Git', 'GitHub', 'Visual Studio Code', 'Figma', 'Microsoft Office 365'],
  },
];

export const TIMELINE: TimelineEntry[] = [
  {
    id: 'seflam-sgl',
    type: 'experience',
    organization: 'Seflam SGL',
    role: 'Industrial Training Intern — Telecommunications',
    period: 'June – August 2026',
    duration: '8 weeks',
    summary:
      'Supervised industrial exposure to telecommunications infrastructure, network hardware operations, and organisational security practices.',
    highlights: [
      'Network infrastructure operations: server rooms, routers, and switches',
      'CCTV systems and fibre-optic communication and cabling',
      'Cybersecurity training, including an authorised GoPhish phishing simulation',
      'Excel attendance records and IT safety procedures',
    ],
  },
  {
    id: 'loctech',
    type: 'experience',
    organization: 'Loctech Institution',
    role: 'Frontend and Backend Web Developer Intern',
    period: '2025',
    duration: '5 months',
    summary:
      'Practical exposure to frontend and backend web development using HTML, CSS, JavaScript, React, and Node.js, including debugging and collaborative development workflows.',
  },
  {
    id: 'pau-education',
    type: 'education',
    organization: 'Pan-Atlantic University',
    role: 'BSc Software Engineering',
    period: 'Expected graduation: 2028',
    location: 'Lagos, Nigeria',
    summary:
      'Undergraduate software engineering programme focused on systems thinking, software design, and algorithmic foundations.',
    highlights: [
      'Relevant coursework: Data Structures and Algorithms, Object-Oriented Analysis and Design, Software Architecture and Design, Operating Systems, Compiler Construction',
    ],
  },
  {
    id: 'coursera-cert',
    type: 'certification',
    organization: 'Coursera',
    role: 'Introduction to Cybersecurity',
    period: 'Certification',
    summary:
      'Foundational security principles covering threat landscapes, network defence fundamentals, and safe operational practices.',
  },
];

export const NAV_ITEMS = [
  { id: 'about', label: 'About', href: '#about' },
  { id: 'projects', label: 'Projects', href: '#projects' },
  { id: 'experience', label: 'Experience', href: '#experience' },
  { id: 'contact', label: 'Contact', href: '#contact' },
] as const;
