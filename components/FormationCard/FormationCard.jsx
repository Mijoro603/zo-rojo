import Link from 'next/link'
import styles from './FormationCard.module.css'

export default function FormationCard({ formation }) {
  return (
    <Link href={`/formation/${formation.slug}`} className={styles.card}>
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
  )
}
