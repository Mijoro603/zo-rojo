import styles from './page.module.css'
import ProjectCard from '@/components/ProjectCard/ProjectCard'
import { getProjects } from '@/lib/data'

export const metadata = {
  title: 'Mes Projets',
  description:
    'Découvrez les projets sur lesquels j\'ai travaillé : applications web, API, outils.',
}

export default function Projects() {
  const projects = getProjects()

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Mes Projets</h1>
      <p className={styles.description}>
        Découvrez les projets sur lesquels j&apos;ai travaillé
      </p>

      <div className={styles.grid}>
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </div>
  )
}
