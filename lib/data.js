import projectsData from '@/data/projects.json'
import formationsData from '@/data/formations.json'
import servicesData from '@/data/services.json'
import aboutData from '@/data/about.json'

// ═══════════════════════════════════════════════════════════
//  PROJETS
// ═══════════════════════════════════════════════════════════

export function getProjects() {
  return [...projectsData].sort((a, b) => {      // ✅ trié
    if (b.year !== a.year) return b.year - a.year
    return b.id.localeCompare(a.id)
  })
}

export function getProjectBySlug(slug) {
  return projectsData.find((p) => p.slug === slug)
}

export function getFeaturedProjects() {
  return getProjects().filter((p) => p.featured)
}

/**
 * Catégories présentes dans les projets, dans un ordre "logique"
 * (les plus valorisantes pour un recruteur d'abord).
 * Retourne uniquement les catégories qui ont au moins 1 projet.
 */
export function getProjectCategories() {
  const ORDER = ['Pro', 'Hackathon', 'Formation', 'Personnel', 'Académique']
  const present = new Set(projectsData.map((p) => p.category))
  return ORDER.filter((c) => present.has(c))
}

// Catégories masquées dans la barre de filtres (mais toujours valides en URL directe)
const HIDDEN_FROM_FILTERS = new Set(['Pro'])

/**
 * Catégories affichées dans la barre de filtres de /projets.
 * Identique à getProjectCategories() mais exclut les catégories
 * "cachées" (ex: Pro).
 */
export function getFilterableProjectCategories() {
  return getProjectCategories().filter((c) => !HIDDEN_FROM_FILTERS.has(c))
}

/**
 * Projets filtrés par catégorie.
 * @param {string} category - 'Pro' | 'Hackathon' | 'Formation' | 'Personnel' | 'Académique' | 'all'
 */

export function getProjectsByCategory(category) {
  const sorted = getProjects()
  if (!category || category === 'all') return sorted
  return sorted.filter((p) => p.category === category)
}

// ═══════════════════════════════════════════════════════════
//  FORMATIONS
// ═══════════════════════════════════════════════════════════

export function getFormations() {
  return formationsData
}

export function getFormationBySlug(slug) {
  return formationsData.find((f) => f.slug === slug)
}

export function getFeaturedFormations() {
  return formationsData.filter((f) => f.featured)
}

// ═══════════════════════════════════════════════════════════
//  SERVICES
// ═══════════════════════════════════════════════════════════

/**
 * Retourne les 5 vrais services.
 * Exclut le dernier item de services.json ("Prêt à collaborer ?")
 * qui contient du HTML Bulma legacy — le CTA sera géré dans
 * la page /services avec un <Link href="/contact"> propre.
 */
export function getServices() {
  return servicesData.filter((s) => !String(s.description).includes('<a'))
}

// ═══════════════════════════════════════════════════════════
//  À PROPOS
// ═══════════════════════════════════════════════════════════

export function getAbout() {
  return aboutData
}

/**
 * Localisation avec clés normalisées (sans accent).
 * Évite les `about.localisation['région']` fragiles côté consommation.
 */
export function getLocalisation() {
  const { ville, région, pays } = aboutData.localisation
  return { ville, region: région, pays }
}
