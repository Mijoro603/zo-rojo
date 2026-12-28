import Link from 'next/link'
import styles from "./page.module.css"
import Tag from "../components/Tag/Tag"
import ProjectCard from '@/components/ProjectCard/ProjectCard'
import { getFeaturedProjects, getServices } from '@/lib/data'   // 🆕 getServices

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
  const featuredProjects = getFeaturedProjects()
  const services = getServices().slice(0, 3)   // 🆕 3 premiers services

  return (
    <>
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
            {/* 🆕 Bouton CV */}
            <a
              href="/CV_Zo_Rojo.pdf"
              download="CV_Zo_Rojo.pdf"
              className={`${styles.btn} ${styles.btnSecondary}`}
            >
              Télécharger mon CV
            </a>
          </div>

          <div className={styles.tagsContainer}>
            {technologies.map((tech) => (
              <Tag key={tech}>{tech}</Tag>
            ))}
          </div>
        </div>
      </div>

      <section className={`container ${styles.featuredSection}`}>
        <h2 className={styles.sectionTitle}>Projets mis en avant</h2>
        <div className={styles.featuredGrid}>
          {featuredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>

      {/* 🆕 Section Services teaser */}
      <section className={`container ${styles.servicesSection}`}>
        <h2 className={styles.sectionTitle}>Mes Services</h2>
        <div className={styles.servicesGrid}>
          {services.map((service, index) => (
            <div key={service.titre} className={styles.serviceCard}>
              <span className={styles.serviceNumber} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className={styles.serviceTitle}>{service.titre}</h3>
              <p className={styles.serviceDescription}>{service.description}</p>
            </div>
          ))}
        </div>
        <div className={styles.servicesCta}>
          <Link href="/services" className={styles.servicesCtaLink}>
            Voir tous les services →
          </Link>
        </div>
      </section>
    </>
  )
}
