import styles from './Footer.module.css'

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <p>© {new Date().getFullYear()} Zo Rojo.</p>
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
