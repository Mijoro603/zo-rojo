import Link from 'next/link'
import styles from './ProjectCard.module.css'
import Tag from '@/components/Tag/Tag'

export default function ProjectCard({ project }) {
  return (
    <Link href={`/projets/${project.slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        <img
          src={project.image}
          alt={project.title}
          className={styles.image}
        />
      </div>
      <div className={styles.content}>
        <h2>{project.title}</h2>
        <p>{project.shortDescription}</p>
        <div className={styles.tags}>
          {project.tags.map((tech) => (
            <Tag key={tech}>{tech}</Tag>
          ))}
        </div>
        <span className={styles.viewMore}>Voir le projet →</span>
      </div>
    </Link>
  )
}
