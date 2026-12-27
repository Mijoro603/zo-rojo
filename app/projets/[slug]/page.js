import { notFound } from 'next/navigation'
import styles from './page.module.css'
import projectsData from '@/data/projects.json'

export function generateStaticParams() {
  return projectsData.map((project) => ({
    slug: project.slug,
  }))
}

// 🆕 Génère les metadata à partir du projet trouvé
export async function generateMetadata({ params }) {
  const { slug } = await params
  const project = projectsData.find((p) => p.slug === slug)

  if (!project) {
    return {
      title: 'Projet non trouvé',
      description: 'Ce projet n\'existe pas ou a été supprimé.',
    }
  }

  return {
    title: project.title,
    description: project.shortDescription,
    openGraph: {
      title: project.title,
      description: project.shortDescription,
      images: [project.image],
    },
  }
}

export default async function ProjectDetail({ params }) {
  const { slug } = await params
  const project = projectsData.find((p) => p.slug === slug)

  if (!project) notFound()

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{project.title}</h1>
        <p className={styles.description}>{project.longDescription}</p>
      </div>

      <div className={styles.content}>
        <div className={styles.imageWrapper}>
          <img
            src={project.image}
            alt={project.title}
            className={styles.image}
          />
        </div>

        <div className={styles.details}>
          <h2>Technologies utilisées</h2>
          <div className={styles.technologies}>
            {project.tags.map((tech) => (
              <span key={tech} className={styles.tech}>
                {tech}
              </span>
            ))}
          </div>

          <div className={styles.links}>
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
            >
              Voir le code →
            </a>
            <a
              href={project.demo}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.link} ${styles.linkPrimary}`}
            >
              Voir la démo →
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
