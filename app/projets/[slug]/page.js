import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import styles from './page.module.css'
import { getProjectBySlug, getProjects } from '@/lib/data'

export function generateStaticParams() {
  return getProjects().map((project) => ({
    slug: project.slug,
  }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const project = getProjectBySlug(slug)

  if (!project) {
    return {
      title: 'Projet non trouvé',
      description: "Ce projet n'existe pas ou a été supprimé.",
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
  const project = getProjectBySlug(slug)

  if (!project) notFound()

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{project.title}</h1>
        <p className={styles.description}>{project.longDescription}</p>
      </div>

      <div className={styles.content}>
        <div className={styles.imageWrapper}>
          <Image
            src={project.image}
            alt={project.title}
            width={800}
            height={500}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px"
            className={styles.image}
            placeholder="blur"
            blurDataURL="data:image/svg+xml;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN88P/BfwYAB3wC924X5pAAAAAASUVORK5CYII="
            priority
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
            {/* Bouton 1 : GitHub */}
            {project.github ? (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.link}
              >
                Voir le code →
              </a>
            ) : (
              <span
                aria-disabled="true"
                className={`${styles.link} ${styles.linkDisabled}`}
              >
                Voir le code →
              </span>
            )}

            {/* Bouton 2 : Démo */}
            {project.demo ? (
              <a
                href={project.demo}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.link} ${styles.linkPrimary}`}
              >
                Voir la démo →
              </a>
            ) : (
              <span
                aria-disabled="true"
                className={`${styles.link} ${styles.linkPrimary} ${styles.linkDisabled}`}
              >
                Voir la démo →
              </span>
            )}

            {/* Bouton 3 : Lien interne Next.js toujours actif */}
            <Link href="/projets" className={styles.link}>
              Voir tous les projets →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
