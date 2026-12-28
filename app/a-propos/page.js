import styles from './page.module.css'
import Accordion from '@/components/Accordion/Accordion'
import { getAbout, getLocalisation } from '@/lib/data'

export const metadata = {
  title: 'À propos',
  description:
    "Découvrez le parcours, les compétences et l'objectif professionnel de Zo Rojo, WEBMASTER & TECH Architect à Madagascar.",
}

export default function About() {
  const about = getAbout()
  const localisation = getLocalisation()

  return (
    <div className="container">
      {/* ─── Hero ───────────────────────────────────── */}
      <header className={styles.hero}>
        <h1 className={styles.name}>{about.nomComplet}</h1>
        <p className={styles.subtitle}>
          {about.nom} · {about.poste}
        </p>
        <p className={styles.location}>
          {localisation.ville} · {localisation.region} · {localisation.pays}
        </p>
      </header>

      {/* ─── Profil ─────────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Profil</h2>
        <p className={styles.profil}>{about.profil}</p>
      </section>

      {/* ─── Objectif ───────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Objectif</h2>
        <blockquote className={styles.objectif}>
          {about.objectif}
        </blockquote>
      </section>

      {/* ─── Formation ──────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Formation</h2>
        <p className={styles.formation}>{about.formation}</p>
      </section>

      {/* ─── Expérience ─────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Expérience professionnelle</h2>
        <div className={styles.experiences}>
          {about.experience.map((exp, index) => (
            <Accordion
              key={index}
              title={exp.poste}
              subtitle={exp.organisation}
            >
              <ul className={styles.missions}>
                {exp.missions.map((mission, mIndex) => (
                  <li key={mIndex}>{mission}</li>
                ))}
              </ul>
            </Accordion>
          ))}
        </div>
      </section>

      {/* ─── Compétences ────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Compétences</h2>

        <div className={styles.skillsGrid}>
          <div className={styles.skillCategory}>
            <h3 className={styles.skillCategoryTitle}>Frontend</h3>
            <div className={styles.tags}>
              {about.competences.frontend.map((tag) => (
                <span key={tag} className={styles.tag}>
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className={styles.skillCategory}>
            <h3 className={styles.skillCategoryTitle}>Backend</h3>
            <div className={styles.tags}>
              {about.competences.backend.map((tag) => (
                <span key={tag} className={styles.tag}>
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className={styles.skillCategory}>
            <h3 className={styles.skillCategoryTitle}>Bases de données</h3>
            <div className={styles.tags}>
              {about.competences.bdd.map((tag) => (
                <span key={tag} className={styles.tag}>
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        <Accordion
          title="Autres compétences"
          subtitle={`${about.competences.autres.length} outils et technologies`}
        >
          <div className={styles.tags}>
            {about.competences.autres.map((tag) => (
              <span key={tag} className={styles.tag}>
                {tag}
              </span>
            ))}
          </div>
        </Accordion>
      </section>
    </div>
  )
}
