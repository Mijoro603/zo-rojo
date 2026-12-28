import Link from 'next/link'
import styles from "./page.module.css"
import Tag from "../components/Tag/Tag"
import ProjectCard from '@/components/ProjectCard/ProjectCard'
import { getFeaturedProjects, getServices } from '@/lib/data'   // 🆕 getServices

const technologies = [
  { label: 'Backend',    items: ['Node.js', 'Express', 'Hono', 'Django', 'FastAPI'] },
  { label: 'Base de données', items: ['PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Oracle'] },
  { label: 'Frontend',   items: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS'] },
]

export const metadata = {
  title: {
    absolute: 'Portfolio de Zo Rojo | Développeur Web Full-Stack',
  },
  description:
    'Découvrez le portfolio de Zo Rojo, développeur web spécialisé en React, Next.js, python3 et Node.js.',
}

export default function Home() {
  const featuredProjects = getFeaturedProjects()
  const services = getServices().slice(0, 3)   // 🆕 3 premiers services

  return (
    <>
      <div className={styles.hero}>
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>
            Bonjour, je suis <span className={styles.highlight}>Zo Rojo</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Développeur Full-Stack · 8 ans d'expérience
          </p>
          <p className={styles.heroDescription}>
            Je conçois et livre des applications web <strong>prêtes pour la production</strong> :
            backend robuste en <strong>Node.js</strong> (Express, Hono) ou <strong>Python</strong>
            (Django, FastAPI), données structurées en <strong>PostgreSQL</strong>, MySQL ou
            SQLite, frontend en <strong>React</strong> et <strong>Next.js</strong>.
            Mon objectif : que votre projet fonctionne dès le premier jour — et tienne
            dans les six mois.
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

          {technologies.map((group) => (
            <div key={group.label} className={styles.techGroup}>
              <span className={styles.techGroupLabel}>{group.label}</span>
              <div className={styles.techGroupItems}>
                {group.items.map((tech) => (
                  <Tag key={tech}>{tech}</Tag>
                ))}
              </div>
            </div>
          ))}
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
