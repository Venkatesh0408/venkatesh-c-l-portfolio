import type { ProjectItem, ProjectTrack } from '../data/projects.ts';

export interface SectionLink {
  id: string;
  label: string;
  code: string;
}

export const PORTFOLIO_SECTIONS: readonly SectionLink[] = [
  { id: 'hero', label: 'Home', code: '00' },
  { id: 'about', label: 'About', code: '01' },
  { id: 'education', label: 'Education', code: '02' },
  { id: 'experience', label: 'Experience', code: '03' },
  { id: 'projects', label: 'Projects', code: '04' },
  { id: 'skills', label: 'Skills', code: '05' },
  { id: 'achievements', label: 'Achievements', code: '06' },
  { id: 'languages', label: 'Languages', code: '07' },
  { id: 'contact', label: 'Contact', code: '08' },
];

/** Extracts display hostname from a deployment URL without throwing on malformed input. */
export function extractHostname(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    return new URL(trimmed).hostname;
  } catch {
    return trimmed.replace(/^https?:\/\//i, '').split('/')[0] ?? trimmed;
  }
}

/** Filters project items by engineering track while returning all items for 'All'. */
export function filterProjectsByTrack(
  projects: readonly ProjectItem[],
  track: ProjectTrack
): ProjectItem[] {
  if (track === 'All') {
    return [...projects];
  }
  return projects.filter((project) => project.track === track);
}
