import Link from 'next/link'
import Image from 'next/image'
import styles from './ProjectCard.module.css'
import Tag from '@/components/Tag/Tag'

export default function ProjectCard({ project }) {
  return (
    <Link href={`/projets/${project.slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        <Image
          src={project.image}
          alt={project.title}
          width={800}
          height={500}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
          className={styles.image}
          placeholder="blur"
          blurDataURL="data:image/svg+xml;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN88P/BfwYAB3wC924X5pAAAAAASUVORK5CYII="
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
