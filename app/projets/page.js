import Link from 'next/link'
import styles from './page.module.css'
import Tag from '@/components/Tag/Tag'
import FavoriteButton from './FavoriteButton'   // 🆕 Client
import ToggleDetails from './ToggleDetails'
import ProjectDetails from './ProjectDetails'
import { projectList } from './data'

export default function Projects() {
  return (
    <div className="container">
      <h1 className="title">Mes Projets</h1>
      <p className="description">
        Découvrez les projets sur lesquels j&apos;ai travaillé
      </p>

      <div className={styles.grid}>
        {projectList.map((project) => (
          <div key={project.slug} className={styles.cardWrapper}>
            <FavoriteButton projectSlug={project.slug} />   {/* 🆕 */}
            <Link href={`/projets/${project.slug}`} className={styles.card}>
              <h2>{project.title}</h2>
              <p>{project.summary}</p>
              <div className={styles.tags}>
                {project.technologies.map((tech) => (
                  <Tag key={tech}>{tech}</Tag>
                ))}
              </div>
              <span className={styles.viewMore}>Voir plus →</span>
            </Link>

            {/* 🆕 Client parent + Server child via children */}
            <ToggleDetails>
              <ProjectDetails slug={project.slug} />
            </ToggleDetails>
          </div>
        ))}
      </div>
    </div>
  )
}
