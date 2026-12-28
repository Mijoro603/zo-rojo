'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import styles from './Navigation.module.css'

const links = [
  { href: '/',          label: 'Accueil'    },
  { href: '/projets',   label: 'Projets'    },
  { href: '/formation', label: 'Formations' },
  { href: '/services',  label: 'Services'   },
  { href: '/a-propos',  label: 'À propos'   },
  { href: '/contact',   label: 'Contact'    },
]

export default function Navigation() {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()

  const toggleMenu = () => setIsOpen((prev) => !prev)
  const closeMenu = useCallback(() => setIsOpen(false), [])

  // Fermer le menu burger à chaque changement de route :
  // - couvre les navigations programmatiques
  // - couvre les boutons Précédent / Suivant du navigateur
  //
  // Désactivation ciblée de deux règles qui ne s'appliquent pas ici :
  // 1. `exhaustive-effect-dependencies` : `pathname` est un TRIGGER
  //    (déclencheur), pas une dépendance lue dans le body de
  //    l'effect. La règle le voit comme "extra" mais c'est voulu —
  //    sans lui, l'effect ne tournerait qu'au mount.
  // 2. `set-state-in-effect` : `closeMenu()` fait un setState pour
  //    synchroniser l'état React avec un système EXTERNE (le router
  //    Next.js). C'est exactement le cas d'usage prévu par la règle
  //    elle-même (synchronisation avec système externe).
  /* oxlint-disable react/exhaustive-effect-dependencies, react/set-state-in-effect */
  useEffect(() => {
    closeMenu()
  }, [pathname, closeMenu])
  /* oxlint-enable react/exhaustive-effect-dependencies, react/set-state-in-effect */

  return (
    <nav className={styles.nav}>
      <div className={styles.container}>
        <Link href="/" className={styles.logo} onClick={closeMenu}>
          Zo Rojo Portfolio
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
