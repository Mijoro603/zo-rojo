import Link from 'next/link'
import styles from './page.module.css'
import formationsData from '@/data/formations.json'

export const metadata = {
  title: 'Mes Formations',
  description:
    'Découvrez les parcours diplômants d\'OpenClassrooms que j\'ai suivis.',
}

export default function Formations() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Mes Formations</h1>
      <p className={styles.description}>
        Découvrez les parcours diplômants d&apos;OpenClassrooms
      </p>

      <div className={styles.grid}>
        {formationsData.map((formation) => (
          <Link
            href={`/formation/${formation.slug}`}
            key={formation.id}
            className={styles.card}
          >
            <div className={styles.imageWrapper}>
              <img
                src={formation.image}
                alt={formation.title}
                className={styles.image}
              />
            </div>
            <div className={styles.content}>
              <h2>{formation.title}</h2>
              <p>{formation.shortDescription}</p>
              <div className={styles.tags}>
                {formation.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <span className={styles.viewMore}>Voir la formation →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
