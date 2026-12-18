/**
 * Everything the site says about you lives in this file.
 * Edit it and rebuild; every page reads from here.
 *
 * Dates use 'YYYY-MM'. Leave `end` out for a role you still hold,
 * and the site keeps its duration current on its own.
 */

export interface Role {
  title: string;
  start: string;
  end?: string;
  highlights: string[];
}

export interface Project {
  slug: string;
  name: string;
  kicker: string;
  summary: string;
  features: string[];
  role: string;
  stack: string[];
  videoUrl: string;
}

export interface SkillTier {
  level: 'Expert' | 'Advanced' | 'Familiar';
  rank: 1 | 2 | 3;
  items: string[];
}

export interface Contest {
  rank: number;
  name: string;
  year: number;
  team: string;
  standingsUrl: string;
}

export interface JudgeProfile {
  site: string;
  value: string;
  caption: string;
  emphasis?: string;
  url: string;
}

export interface Activity {
  year: number;
  text: string;
}

export const PROFILE = {
  name: 'Md. Mamun Hossain',
  namePrefix: 'Md.',
  firstName: 'Mamun',
  lastName: 'Hossain',
  shortName: 'Mamun Hossain',
  initials: 'MH',
  title: 'Principal Software Engineer',
  company: 'Orbitax',
  city: 'Dhaka',
  location: 'Mirpur, Dhaka 1216, Bangladesh',
  email: 'wmamunhossain@gmail.com',
  github: 'https://github.com/wmamunhossain',
  githubLabel: 'github.com/wmamunhossain',
  linkedin: 'https://www.linkedin.com/in/wmamunhossain',
  linkedinLabel: 'linkedin.com/in/wmamunhossain',
  handle: 'nighthowler',
  summary:
    'I lead a team of five at Orbitax Bangladesh and have built international tax software there since 2016, from ETL pipelines and an API gateway to microservices and Angular front ends. Before that, I competed in national programming contests for Shahjalal University.',
} as const;

export const EMPLOYMENT = {
  company: 'Orbitax Bangladesh Limited',
  shortName: 'Orbitax',
  url: 'https://www.orbitax.com/',
  description: 'International tax technology',
  start: '2016-11',
  roles: [
    {
      title: 'Principal Software Engineer',
      start: '2026-01',
      highlights: [
        'Lead a team of five that runs the ETL process, cleaning and organizing raw data so it is ready for analytics and business calculations.',
      ],
    },
    {
      title: 'Senior Software Engineer',
      start: '2022-08',
      end: '2025-12',
      highlights: [
        'Implemented a highly responsive API gateway that strengthens security and improves external data sharing.',
      ],
    },
    {
      title: 'Software Engineer',
      start: '2019-02',
      end: '2022-07',
      highlights: [
        'Developed a dynamic form creator where field dependencies, customization and other complex behavior are configured instead of coded.',
        'Designed a generic grid that can list any database model and run complex operations on it from the front end.',
      ],
    },
    {
      title: 'Associate Software Engineer',
      start: '2016-11',
      end: '2019-01',
      highlights: [
        'Applied the flyweight design pattern to cut object creation, producing a lighter and faster grid.',
        'Implemented a database copy module that duplicates all data with new primary keys while preserving relationships and applying the related changes.',
      ],
    },
  ] as Role[],
};

export const PROJECTS: Project[] = [
  {
    slug: 'international-tax-platform',
    name: 'International Tax Platform',
    kicker: 'Tax management platform',
    summary: 'An all-in-one tax management platform with comprehensive tools and features.',
    features: [
      'Change reports',
      'Due-date tracking',
      'Entity and transaction tracking',
      'Designer',
      'Tax forms',
      'News categorization',
    ],
    role: 'Developed microservices and highly responsive front-end modules.',
    stack: ['Angular 17', 'TypeScript', 'RabbitMQ', 'Centrifugo', '.NET Core 3.1', 'MongoDB'],
    videoUrl: 'https://www.youtube.com/watch?v=FAedLI20kV8',
  },
  {
    slug: 'beps-action-manager',
    name: 'BEPS Action Manager',
    kicker: 'Tax research and reporting',
    summary:
      'An automated process for tax research, data management, reporting and filing in a single solution.',
    features: ['Tax research', 'Data management', 'Reporting', 'Filing'],
    role: 'Designed and built reusable components and RESTful APIs.',
    stack: ['AngularJS 1.x', 'TypeScript', 'Node.js', 'RabbitMQ', 'SocketCluster', 'Elasticsearch'],
    videoUrl: 'https://www.youtube.com/watch?v=sdblXgm8N2A',
  },
];

export const SKILLS: SkillTier[] = [
  { level: 'Expert', rank: 3, items: ['C', 'C++'] },
  { level: 'Advanced', rank: 2, items: ['TypeScript', 'C#', 'Angular', 'NgRx'] },
  { level: 'Familiar', rank: 1, items: ['GraphQL', 'Node.js', 'Java', 'MongoDB'] },
];

export const ALSO_USED = [
  '.NET Core',
  'RabbitMQ',
  'Elasticsearch',
  'Centrifugo',
  'SocketCluster',
  'AngularJS',
];

export const CONTESTS: Contest[] = [
  {
    rank: 6,
    name: 'BUET Inter-University Programming Contest',
    year: 2015,
    team: 'SUST_Axiom',
    standingsUrl: 'https://algo.codemarshal.org/contests/buet-iupc-2015/standings',
  },
  {
    rank: 8,
    name: 'RUET National Collegiate Programming Contest',
    year: 2015,
    team: 'SUST_Googly',
    standingsUrl: 'http://www.progkriya.org/ranklist/2015/ruet.html',
  },
  {
    rank: 11,
    name: 'ACM-ICPC Bangladesh National Collegiate Programming Contest',
    year: 2016,
    team: 'SUST_OnceMore',
    standingsUrl: 'https://algo.codemarshal.org/contests/ncpc-uap-2016/standings',
  },
];

export const JUDGES: JudgeProfile[] = [
  {
    site: 'Codeforces',
    value: '1720',
    caption: 'Max rating',
    emphasis: 'Expert',
    url: 'https://codeforces.com/profile/71.mamun',
  },
  {
    site: 'LeetCode',
    value: 'Top 5.81%',
    caption: 'Global ranking 28,407 of 509,180',
    url: 'https://leetcode.com/nighthowler/',
  },
];

export const ACTIVITIES: Activity[] = [
  { year: 2016, text: 'Bangladesh National Programming Camp, Advanced group' },
  { year: 2016, text: 'Judge and problem setter, SUST Intra-University Programming Contest' },
];

export const EDUCATION = {
  school: 'Shahjalal University of Science & Technology',
  shortName: 'SUST',
  url: 'https://www.sust.edu/',
  place: 'Sylhet, Bangladesh',
  degree: 'Bachelor of Science in Computer Science and Engineering',
  shortDegree: 'B.Sc. in Computer Science',
  years: '2012 – 2016',
  shortYears: '2012–16',
  cgpa: '3.59',
  scale: '4.00',
  merit: 5,
};

export function findProject(slug: string | null | undefined): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}

export function ordinalSuffix(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return 'th';
  return ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
}
