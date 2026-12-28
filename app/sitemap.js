import projectsData from '@/data/projects.json'
import formationsData from '@/data/formations.json'

const SITE_URL = 'https://zo-rojo.vercel.app'

export default function sitemap() {
  const staticPages = [
    '', '/projets', '/formation', '/services', '/a-propos', '/contact',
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

  // const categories = ['Pro', 'Hackathon', 'Formation', 'Personnel', 'Académique']
  const categories = ['Hackathon', 'Formation', 'Personnel', 'Académique']
  const categoryPages = categories.map((cat) => ({
    url: `${SITE_URL}/projets?category=${cat}`,
    lastModified: new Date(),
    priority: 0.6,
  }))

  const formationPages = formationsData.map((formation) => ({
    url: `${SITE_URL}/formation/${formation.slug}`,
    lastModified: new Date(),
    priority: formation.featured ? 0.8 : 0.64,
  }))

    return [...staticPages, ...projectPages, ...categoryPages, ...formationPages]
}
