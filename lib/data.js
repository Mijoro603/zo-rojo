import projectsData from '@/data/projects.json'
import formationsData from '@/data/formations.json'

// ═══════════════ PROJETS ═══════════════

export function getProjects() {
  return projectsData
}

export function getProjectBySlug(slug) {
  return projectsData.find((p) => p.slug === slug)
}

export function getFeaturedProjects() {
  return projectsData.filter((p) => p.featured)
}

// ═══════════════ FORMATIONS ═══════════════

export function getFormations() {
  return formationsData
}

export function getFormationBySlug(slug) {
  return formationsData.find((f) => f.slug === slug)
}

export function getFeaturedFormations() {
  return formationsData.filter((f) => f.featured)
}
