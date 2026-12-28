'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import styles from './Navigation.module.css'

const links = [
  { href: '/',          label: 'Accueil'    },
  { href: '/projets',   label: 'Projets'    },
  { href: '/formation', label: 'Formations' },
  { href: '/a-propos',  label: 'À propos'   },
  { href: '/contact',   label: 'Contact'    },
]

export default function Navigation() {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()

  const toggleMenu = () => setIsOpen((prev) => !prev)
  const closeMenu = useCallback(() => setIsOpen(false), [])

  // Ferme le menu burger à chaque changement de route (navigation
  // programmatique, bouton Précédent/Suivant, clic sur un lien...).
  // Le setState dans l'effect est intentionnel et idiomatique ici :
  // il synchronise l'état React avec un événement externe (route).
  // eslint-disable-next-line react/set-state-in-effect -- synchronisation avec usePathname externe
  useEffect(() => {
    closeMenu()
  }, [pathname, closeMenu])

  return (
    <nav className={styles.nav}>
      <div className={styles.container}>
        <Link href="/" className={styles.logo} onClick={closeMenu}>
          Mon Portfolio
        </Link>

        <button
          className={styles.burger}
          onClick={toggleMenu}
          aria-label={isOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={isOpen}
        >
          <span className={isOpen ? styles.burgerOpen : ''}></span>
          <span className={isOpen ? styles.burgerOpen : ''}></span>
          <span className={isOpen ? styles.burgerOpen : ''}></span>
        </button>

        <ul className={`${styles.menu} ${isOpen ? styles.menuOpen : ''}`}>
          {links.map((link) => {
            const isActive =
              link.href === '/'
                ? pathname === '/'
                : pathname.startsWith(link.href)

            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={closeMenu}
                  className={isActive ? `${styles.link} ${styles.active}` : styles.link}
                >
                  {link.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}
