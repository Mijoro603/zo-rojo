import Link from 'next/link'
import Image from 'next/image'
import styles from './FormationCard.module.css'

export default function FormationCard({ formation }) {
  return (
    <Link href={`/formation/${formation.slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        <Image
          src={formation.image}
          alt={formation.title}
          width={800}
          height={500}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px"
          className={styles.image}
          placeholder="blur"
          blurDataURL="data:image/svg+xml;base64,..."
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
