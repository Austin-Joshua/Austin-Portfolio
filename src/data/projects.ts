import type { ProjectItem } from '@/types/portfolio';

export const projectsData: readonly ProjectItem[] = [
  {
    slug: 'agriflux',
    indexCode: 'P-01',
    title: 'AgriFlux',
    category: 'ai-ml',
    categoryLabel: 'AI & ML',
    summary:
      'AI-driven agricultural intelligence and autonomous irrigation platform delivering crop insights and data-backed recommendations for smallholder farmers.',
    role: 'Full-Stack & AI Developer (Team TechNova)',
    stack: ['React', 'TypeScript', 'Node.js', 'Python', 'MongoDB', 'Docker', 'GitHub Actions'],
    skillIds: ['react', 'typescript', 'nodejs', 'python', 'mongodb', 'docker', 'git', 'github-actions'],
    problem:
      'Smallholder farms and agricultural cooperatives lack unified decision tools connecting field telemetry, environmental datasets, and actionable irrigation/crop guidance.',
    approach:
      'Built a React + TypeScript frontend integrated with a Node.js/Express and Python backend backed by MongoDB, container packaging with Docker, and automated CI/CD checks via GitHub Actions.',
    outcomes: ['Best Performance Award — Techathon 2K26'],
    links: {
      github: 'https://github.com/Austin-Joshua/AgriFlux',
      live: 'https://agri-flux-sandy.vercel.app',
    },
  },
  {
    slug: 'civiq',
    indexCode: 'P-02',
    title: 'CIVIQ',
    category: 'software-engineering',
    categoryLabel: 'Software Engineering',
    summary:
      'Municipal waste-management operations platform unifying smart-bin tracking, collection routing, zone alerts, and field team workflows.',
    role: 'Full-Stack Developer (Team TechNova)',
    stack: ['Next.js', 'React', 'TypeScript', 'Go', 'MongoDB', 'Tailwind CSS'],
    skillIds: ['nextjs', 'react', 'typescript', 'go', 'mongodb', 'tailwind'],
    problem:
      'Municipal sanitation teams need coordinated visibility across zone sensors, pickup routing, and field resolution statuses without brittle ad-hoc spreadsheets.',
    approach:
      'Architected a Next.js App Router TypeScript dashboard proxying `/api/*` requests to a Go (Gin) REST API service with JWT auth and MongoDB persistence.',
    outcomes: ['Best Prototype Award — Code of Thrones (National, 120 teams)'],
    links: {
      github: 'https://github.com/Austin-Joshua/CIVIQ',
      live: 'https://civiq-frontend.vercel.app',
    },
  },
  {
    slug: 'resq-meal',
    indexCode: 'P-03',
    title: 'ResQ Meal',
    category: 'software-engineering',
    categoryLabel: 'Software Engineering',
    summary:
      'Real-time food-redistribution platform matching surplus restaurant meals with nearby NGOs and volunteers using live delivery coordination.',
    role: 'Full-Stack Developer (Team TechNova)',
    stack: ['React', 'TypeScript', 'Spring Boot', 'Java', 'MySQL', 'Socket.IO', 'Docker'],
    skillIds: ['react', 'typescript', 'springboot', 'java', 'mysql', 'socketio', 'docker'],
    problem:
      'Perishable surplus food from restaurants often expires before charities and volunteers can discover, claim, and coordinate safe pickup windows.',
    approach:
      'Implemented surplus listing, location- and capacity-aware matching, multilingual support, and live Socket.IO event notifications backed by Spring Boot, MySQL, and Docker Compose.',
    outcomes: ['Impact Ignite Award — INNOCLASH \'26 (International)'],
    links: {
      github: 'https://github.com/Austin-Joshua/ResQ_Meal',
      live: null,
    },
  },
  {
    slug: 'rit-digital-twin',
    indexCode: 'P-04',
    title: 'RIT Digital Twin',
    category: 'interactive-3d',
    categoryLabel: 'Interactive 3D',
    summary:
      'Spatial campus digital twin and ERP planning dashboard with explicit simulation sourcing across buildings, timetables, occupancy estimates, and alerts.',
    role: 'Developer',
    stack: ['React', 'JavaScript', 'Three.js', 'Spring Boot', 'Java', 'MySQL'],
    skillIds: ['react', 'javascript', 'threejs', 'springboot', 'java', 'mysql'],
    problem:
      'Campus operations staff require a unified spatial view connecting classroom schedules, capacity estimates, and operational alerts with transparent source attribution.',
    approach:
      'Built an interactive spatial frontend with React, Three.js, and Leaflet backed by a Spring Boot and MySQL API enforcing explicit simulation vs. historical data labels.',
    links: {
      github: 'https://github.com/Austin-Joshua/RIT-Digital-Twin',
      live: 'https://digital-twin-lemon.vercel.app',
    },
  },
  {
    slug: 'neuroram',
    indexCode: 'P-05',
    title: 'NeuroRAM',
    category: 'ai-ml',
    categoryLabel: 'AI & ML',
    summary:
      'Predictive system memory telemetry tool combining live RAM/swap monitoring, historical logging, and scikit-learn forecasting in a FastAPI + React dashboard.',
    role: 'Author',
    stack: ['Python', 'FastAPI', 'scikit-learn', 'Pandas', 'NumPy', 'React'],
    skillIds: ['python', 'fastapi', 'sklearn', 'pandas', 'numpy', 'react'],
    problem:
      'Standard OS monitors inspect instantaneous memory consumption without historical telemetry forecasting or risk scoring before swap pressure degrades responsiveness.',
    approach:
      'Combined Python system telemetry collection, SQLite time-series storage, and RandomForest regression via scikit-learn exposed through FastAPI endpoints.',
    links: {
      github: 'https://github.com/Austin-Joshua/NeuroRAM',
      live: null,
    },
  },
  {
    slug: 'cortex-mail',
    indexCode: 'P-06',
    title: 'Cortex Mail',
    category: 'ai-ml',
    categoryLabel: 'AI & ML',
    summary:
      'AI-assisted Gmail attention layer computing live Cortex Scores for inbox load, sender analytics, automated triage, and Nexora Brain Q&A.',
    role: 'Creator & Full-Stack Engineer',
    stack: ['React', 'TypeScript', 'Spring Boot', 'Java', 'PostgreSQL', 'Claude AI'],
    skillIds: ['react', 'typescript', 'springboot', 'java', 'postgresql'],
    problem:
      'High-volume academic and engineering inboxes bury urgent action items beneath newsletters, automated alerts, and fragmented threads.',
    approach:
      'Built a React 19 PWA frontend coupled with a Spring Boot 3 / Java 17 REST backend, Supabase PostgreSQL + Flyway migrations, and AI classification workflows.',
    outcomes: ['Production PWA + Spring Boot deployment'],
    links: {
      github: 'https://github.com/Austin-Joshua/Cortex-Mail',
      live: 'https://nexora-ten-olive.vercel.app/',
    },
  },
  {
    slug: 'learnflow',
    indexCode: 'P-07',
    title: 'LearnFlow LMS',
    category: 'software-engineering',
    categoryLabel: 'Software Engineering',
    summary:
      'Server-authoritative learning management and assessment platform with ACID progression, Lua/Redis rate limiting, HMAC-SHA256 diplomas, and AI tutoring.',
    role: 'System Architect & Developer',
    stack: ['React', 'TypeScript', 'FastAPI', 'Python', 'PostgreSQL', 'Redis', 'Docker'],
    skillIds: ['react', 'typescript', 'fastapi', 'python', 'postgresql', 'redis', 'docker'],
    problem:
      'Academic assessment platforms require tamper-resistant server grading, verifiable credentials, and rate-limited API concurrency under peak exam loads.',
    approach:
      'Engineered a FastAPI + PostgreSQL 15 backend with Redis 7 Lua token buckets, Docker Compose orchestration, 138 passing Vitest specs, and React 19 UI.',
    outcomes: ['138 automated frontend specs passing · HMAC-SHA256 diploma signing'],
    links: {
      github: 'https://github.com/Austin-Joshua/Learn-Flow',
      live: 'https://learn-flow-steel.vercel.app',
    },
  },
  {
    slug: 'aivoa-ai-rca',
    indexCode: 'P-08',
    title: 'AIVOA.AI RCA',
    category: 'ai-ml',
    categoryLabel: 'AI & ML',
    summary:
      'Investigator-controlled Root Cause Analysis and CAPA intelligence prototype for pharmaceutical API manufacturing aligned with ICH Q9/Q10 traceability.',
    role: 'AI Systems Architect',
    stack: ['React', 'TypeScript', 'Python', 'FastAPI', 'LangGraph', 'PostgreSQL'],
    skillIds: ['react', 'typescript', 'python', 'fastapi', 'langgraph', 'postgresql'],
    problem:
      'Pharmaceutical QA investigators spend days synthesizing deviation histories and CAPA proposals across siloed electronic logs without immutable audit trails.',
    approach:
      'Orchestrated a 13-node LangGraph investigation StateGraph over FastAPI, AsyncIO PostgreSQL 16 + Alembic, and fail-fast RBAC with immutable checksum audit trails.',
    outcomes: ['13-node LangGraph workflow · PBKDF2-HMAC-SHA256 audit architecture'],
    links: {
      github: 'https://github.com/Austin-Joshua/AIVOA-AI-RCA',
      live: null,
    },
  },
  {
    slug: 'farmsync',
    indexCode: 'P-09',
    title: 'FarmSync',
    category: 'ai-ml',
    categoryLabel: 'AI & ML',
    summary:
      'Precision agriculture intelligence suite combining 131 REST endpoints, 99.55% Random Forest crop prediction, Qiskit VQC experiments, and 6 regional languages.',
    role: 'Full-Stack & ML Developer',
    stack: ['React', 'TypeScript', 'Spring Boot', 'Java', 'FastAPI', 'Python', 'scikit-learn', 'Qiskit', 'PostgreSQL', 'Redis'],
    skillIds: ['react', 'typescript', 'springboot', 'java', 'fastapi', 'python', 'sklearn', 'qiskit', 'postgresql', 'redis', 'github-actions'],
    problem:
      'Smallholder growers need localized, multilingual crop, yield, and disease intelligence without switching across disconnected advisory tools.',
    approach:
      'Unified a React + Leaflet/Recharts web client with a Spring Boot 3.2 core API, FastAPI ML microservice (scikit-learn + Qiskit AerSimulator), Redis cache, and CI/CD.',
    outcomes: ['131 REST APIs · 99.55% ML crop recommendation accuracy · 6 languages'],
    links: {
      github: 'https://github.com/Austin-Joshua/FarmSync',
      live: 'https://farm-sync-sepia.vercel.app/',
    },
  },
  {
    slug: 'infinitus-portal',
    indexCode: 'P-10',
    title: 'INFINITUS Web Portal',
    category: 'interactive-3d',
    categoryLabel: 'Interactive 3D',
    summary:
      'Official web portal of the Mathematics Club at Rajalakshmi Institute of Technology featuring procedural Bernoulli lemniscate choreography and CI automation.',
    role: 'Club President & Lead Developer',
    stack: ['Next.js', 'React', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'GitHub Actions'],
    skillIds: ['nextjs', 'react', 'typescript', 'javascript', 'tailwind', 'git', 'github-actions'],
    problem:
      'The university Mathematics Club needed an expressive, high-contrast digital flagship showcasing events, leadership, and mathematical motion without server lock-in.',
    approach:
      'Designed an ink-and-paper Next.js 15 / React 19 portal with custom curtain reveal, plotted Bernoulli lemniscate canvas choreography, and GitHub Actions CI.',
    outcomes: ['Official production portal for Infinitus @ RIT Chennai'],
    links: {
      github: 'https://github.com/Austin-Joshua/infinitus',
      live: 'https://infinitus-seven.vercel.app',
    },
  },
];
