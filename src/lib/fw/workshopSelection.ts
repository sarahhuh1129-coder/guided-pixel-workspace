import type { Match } from './matching';
import type { Project } from './types';

export function selectedAvailableWorkshop(p: Project, matches: Match[]) {
  return matches.find((m) => m.workshop.id === p.selectedWorkshopId && m.overall !== 'conflict');
}

export function selectWorkshop(p: Project, match: Match): Project {
  if (match.overall === 'conflict') return p;
  return { ...p, selectedWorkshopId: match.workshop.id, selectedWorkshopName: match.workshop.name,
    workshopChat: p.selectedWorkshopId === match.workshop.id ? p.workshopChat : [] };
}