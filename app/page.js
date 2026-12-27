import Link from 'next/link'          // 👈 ajoute l'import
import styles from "./page.module.css"
import Tag from "../components/Tag/Tag"

const technologies = [
  "React",
  "Next.js",
  "Node.js",
  "TypeScript",
  "Tailwind CSS",
]

export const metadata = {
  title: {
    absolute: 'Portfolio de Zo Rojo | Développeur Web Full-Stack',
  },
  description:
    'Découvrez le portfolio de Zo Rojo, développeur web spécialisé en React, Next.js et Node.js.',
}

export default function Home() {
  return (
    <div className={styles.hero}>
      <div className={styles.heroContent}>
        <h1 className={styles.heroTitle}>
          Bonjour, je suis <span className={styles.highlight}>Rojo Zo</span>
        </h1>
        <p className={styles.heroSubtitle}>
          Développeur Web Full-Stack
        </p>
        <p className={styles.heroDescription}>
          Je crée des applications web modernes, performantes et accessibles
          avec React, Next.js et Node.js.
        </p>
        <div className={styles.heroButtons}>
          <Link href="/projets" className={`${styles.btn} ${styles.btnPrimary}`}>
            Voir mes projets
          </Link>
          <Link href="/contact" className={`${styles.btn} ${styles.btnSecondary}`}>
            Me contacter
          </Link>
        </div>

         <div className={styles.tagsContainer}>
          {technologies.map((tech, index) => (
            <Tag key={index}>{tech}</Tag>
          ))}
        </div>
      </div>
    </div>
  )
}
