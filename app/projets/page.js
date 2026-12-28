import Link from 'next/link'
import styles from './page.module.css'
import ProjectCard from '@/components/ProjectCard/ProjectCard'
import {
  getProjectsByCategory,
  getFilterableProjectCategories,
} from '@/lib/data'

/* export const metadata = {
  title: 'Mes Projets',
  description:
    "Découvrez les projets sur lesquels j'ai travaillé : applications web, API, outils.",
} */

export async function generateMetadata({ searchParams }) {
  const { category = 'all' } = await searchParams
  const title =
    category === 'all'
      ? 'Mes Projets'
      : `Mes Projets — ${CATEGORY_LABELS[category] || category}`

  return {
    title,
    description: `Découvrez les projets ${category === 'all' ? '' : `de catégorie ${category} `}sur lesquels j'ai travaillé.`,
  }
}

// Mapping catégorie → label d'affichage (plus lisible que la valeur brute)
const CATEGORY_LABELS = {
  Pro: 'Pro',
  Hackathon: 'Hackathon',
  Formation: 'Formation',
  Personnel: 'Personnel',
  Académique: 'Académique',
}

export default async function Projects({ searchParams }) {
  // Next.js 16 : searchParams est une Promise
  const { category = 'all' } = await searchParams

  // const categories = getProjectCategories()          // ['Pro', 'Hackathon', ...]
  const categories = getFilterableProjectCategories()
  const projects = getProjectsByCategory(category)   // triés année DESC

  // Nombre total de projets (pour le compteur du filtre "Tous")
  const totalCount = getProjectsByCategory('all').length

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Mes Projets</h1>
      <p className={styles.description}>
        Découvrez les projets sur lesquels j&apos;ai travaillé
      </p>

      {/* Barre de filtres — Server pur, aucun JS */}
      <nav className={styles.filters} aria-label="Filtrer les projets par catégorie">
        <Link
          href="/projets"
          className={category === 'all' ? styles.filterActive : styles.filter}
        >
          Tous <span className={styles.filterCount}>{totalCount}</span>
        </Link>

        {categories.map((cat) => {
          const count = getProjectsByCategory(cat).length
          return (
            <Link
              key={cat}
              href={`/projets?category=${cat}`}
              className={category === cat ? styles.filterActive : styles.filter}
            >
              {CATEGORY_LABELS[cat] || cat}{' '}
              <span className={styles.filterCount}>{count}</span>
            </Link>
          )
        })}
      </nav>

      {/* Résultat */}
      {projects.length === 0 ? (
        <p className={styles.empty}>
          Aucun projet dans cette catégorie pour l&apos;instant.
        </p>
      ) : (
        <div className={styles.grid}>
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  )
}
