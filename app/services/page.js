import Link from 'next/link'
import styles from './page.module.css'
import { getServices } from '@/lib/data'

export const metadata = {
  title: 'Mes Services',
  description:
    "Découvrez les services que je propose : conception web, développement d'applications, UX/UI Design, SEO et gestion de bases de données.",
}

export default function Services() {
  const services = getServices()

  return (
    <div className="container">
      <h1 className="title">Mes Services</h1>
      <p className="description">
        Ce que je peux faire pour vous accompagner dans vos projets
      </p>

      <div className={styles.grid}>
        {services.map((service, index) => (
          <article key={service.titre} className={styles.card}>
            <span className={styles.number} aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <h2 className={styles.cardTitle}>{service.titre}</h2>
            <p className={styles.cardDescription}>{service.description}</p>
          </article>
        ))}
      </div>

      <section className={styles.cta} aria-label="Prise de contact">
        <h2 className={styles.ctaTitle}>Prêt à collaborer ?</h2>
        <p className={styles.ctaText}>
          Contactez-moi et transformons vos idées en solutions concrètes.
        </p>
        <Link href="/contact" className={styles.ctaButton}>
          Me contacter →
        </Link>
      </section>
    </div>
  )
}
