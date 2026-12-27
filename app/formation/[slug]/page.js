import { notFound } from 'next/navigation'
import styles from './page.module.css'
import formationsData from '@/data/formations.json'

export function generateStaticParams() {
  return formationsData.map((formation) => ({
    slug: formation.slug,
  }))
}

// 🆕 Génère les metadata à partir de la formation trouvée
export async function generateMetadata({ params }) {
  const { slug } = await params
  const formation = formationsData.find((f) => f.slug === slug)

  if (!formation) {
    return {
      title: 'Formation non trouvée',
      description: 'Cette formation n\'existe pas ou a été supprimée.',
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
  const formation = formationsData.find((f) => f.slug === slug)

  // ✅ Bug corrigé : notFound() seul suffit (le bloc manuel était mort)
  if (!formation) notFound()

  // Si la formation n'existe pas, afficher un message
  /* if (!formation) {
    return (
      <div className={styles.container}>
        <h1>Formation non trouvée</h1>
        <p>Cette formation n&apos;existe pas ou a été supprimée.</p>
      </div>
    );
  } */

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{formation.title}</h1>
        <p className={styles.description}>{formation.longDescription}</p>
      </div>

      <div className={styles.content}>
        <div className={styles.imageWrapper}>
          <img
            src={formation.image}
            alt={formation.title}
            className={styles.image}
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
