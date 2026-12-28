import styles from './Footer.module.css'

// Constante calculée une seule fois au chargement du module
// (build-time en SSG, server-start en SSR).
// Évite l'appel impur `new Date()` à chaque render.
const CURRENT_YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <p>© {CURRENT_YEAR} Zo Rojo.</p>
      <p className={styles.links}>
        <a
          href="https://github.com/mijoro603"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        <a
          href="https://mg.linkedin.com/in/rojoniaina-zosalama-rakotomanana-7b324186"
          target="_blank"
          rel="noopener noreferrer"
        >
          LinkedIn
        </a>
      </p>
    </footer>
  )
}
