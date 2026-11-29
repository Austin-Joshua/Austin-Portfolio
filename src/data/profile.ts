import type { ProfileData } from '@/types/portfolio';

export const profileData: ProfileData = {
  name: 'Austin Joshua',
  roleLabel: 'B.E. CSE Student · Full-Stack & Applied AI Engineer',
  heroTagline:
    'Building full-stack platforms, multi-agent AI pipelines, and interactive 3D engineering systems across 26+ public GitHub repositories.',
  aboutParagraphs: [
    'I am a B.E. Computer Science and Engineering undergraduate at Rajalakshmi Institute of Technology (2024–2028) in Chennai, focused on production-oriented full-stack architectures, backend systems, and applied machine learning.',
    'Across 26+ public GitHub repositories and national/international hackathon wins—including AgriFlux, CIVIQ, ResQ Meal, FarmSync (131 REST APIs, 99.55% Random Forest crop accuracy), LearnFlow LMS, and AIVOA.AI RCA—I engineer scalable platforms with React, Next.js, TypeScript, Python, Java/Spring Boot, Go, FastAPI, PostgreSQL, and LangGraph, while leading INFINITUS (RIT Mathematics Club) as President and coordinating TECHritz.',
  ],
  aboutPendingNotice:
    'Verified personal narrative and academic profile details will be published here prior to release.',
  portrait: {
    src: '/assets/portrait/austin-joshua-cutout.png',
    alt: 'Austin Joshua — Computer Science Engineering student and developer',
    width: 376,
    height: 732,
  },
  resume: {
    url: '/assets/resume/Austin_Joshua_Resume.pdf',
    label: 'Download Résumé',
    sizeLabel: 'PDF',
  },
};
