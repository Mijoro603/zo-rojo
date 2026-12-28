import dynamic from 'next/dynamic'
import styles from './page.module.css'

const ContactForm = dynamic(
  () => import('@/components/ContactForm/ContactForm'),
  {
    loading: () => <p>Chargement du formulaire...</p>,
  }
)

export const metadata = {
  title: 'Contact',
  description:
    "Une question ? Un projet ? N'hésitez pas à me contacter via le formulaire.",
}

export default function Contact() {
  return (
    <div className="container">
      <h1 className="title">Me Contacter</h1>
      <p className="description">
        Une question ? Un projet ? N&apos;hésitez pas à me contacter ! Et
        n&apos;oubliez pas de mentionner votre pays si possible.
      </p>

      <div className={styles.contactWrapper}>
        <div className={styles.contactInfo}>
          <h2>Coordonnées</h2>
          <div className={styles.infoItem}>
            <strong>Email :</strong>
            <a href="mailto:mijoro.ei@gmail.com">mijoro.ei@gmail.com</a>
          </div>
          <div className={styles.infoItem}>
            <strong>LinkedIn :</strong>
            <a
              href="https://mg.linkedin.com/in/rojoniaina-zosalama-rakotomanana-7b324186"
              target="_blank"
              rel="noopener noreferrer"
            >
              Mon profil LinkedIn
            </a>
          </div>
          <div className={styles.infoItem}>
            <strong>GitHub :</strong>
            <a
              href="https://github.com/Mijoro603/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Mon profil GitHub
            </a>
          </div>
        </div>

        <ContactForm />
      </div>
    </div>
  )
}
