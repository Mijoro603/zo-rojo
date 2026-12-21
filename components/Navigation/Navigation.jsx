'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import styles from './Navigation.module.css'

const links = [
  { href: '/',         label: 'Accueil'   },
  { href: '/projets',  label: 'Projets'   },   // 👈 dossier app/projets
  { href: '/formation', label: 'Formations'  },   // 👈 dossier app/formation
  { href: '/a-propos', label: 'À propos'  },   // 👈 dossier app/a-propos
  { href: '/contact',  label: 'Contact'   },
]

export default function Navigation() {
  const pathname = usePathname()

  return (
    <nav className={styles.nav}>
      {links.map((link) => {
        const isActive =
          link.href === '/'
            ? pathname === '/'
            : pathname.startsWith(link.href)

        return (
          <Link
            key={link.href}
            href={link.href}
            className={isActive ? `${styles.link} ${styles.active}` : styles.link}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
