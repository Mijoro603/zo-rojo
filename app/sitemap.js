import projectsData from '@/data/projects.json'
import formationsData from '@/data/formations.json'

const SITE_URL = 'https://zo-rojo.vercel.app'

export default function sitemap() {
  const staticPages = [
    '', '/projets', '/formation', '/a-propos', '/contact',
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    priority: path === '' ? 1 : 0.8,
  }))

  const projectPages = projectsData.map((project) => ({
    url: `${SITE_URL}/projets/${project.slug}`,
    lastModified: new Date(),
    priority: project.featured ? 0.8 : 0.64,
  }))

  const formationPages = formationsData.map((formation) => ({
    url: `${SITE_URL}/formation/${formation.slug}`,
    lastModified: new Date(),
    priority: formation.featured ? 0.8 : 0.64,
  }))

  return [...staticPages, ...projectPages, ...formationPages]
}
