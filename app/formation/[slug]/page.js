import Image from 'next/image'
import { notFound } from 'next/navigation'
import styles from './page.module.css'
import { getFormationBySlug, getFormations } from '@/lib/data'

export function generateStaticParams() {
  return getFormations().map((formation) => ({
    slug: formation.slug,
  }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const formation = getFormationBySlug(slug)

  if (!formation) {
    return {
      title: 'Formation non trouvée',
      description: "Cette formation n'existe pas ou a été supprimée.",
    }
  }

  return {
    title: formation.title,
    description: formation.shortDescription,
    openGraph: {
      title: formation.title,
      description: formation.shortDescription,
      images: [formation.image],
    },
  }
}

export default async function FormationDetail({ params }) {
  const { slug } = await params
  const formation = getFormationBySlug(slug)

  if (!formation) notFound()

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{formation.title}</h1>
        <p className={styles.description}>{formation.longDescription}</p>
      </div>

      <div className={styles.content}>
        <div className={styles.imageWrapper}>
          <Image
            src={formation.image}
            alt={formation.title}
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
          <h2>Détails</h2>
          <div className={styles.technologies}>
            {formation.tags.map((tag) => (
              <span key={tag} className={styles.tech}>
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
