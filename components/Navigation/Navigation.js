'use client'

import { useState, useEffect } from 'react'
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
  const closeMenu  = () => setIsOpen(false)

  // 1) Bloque le scroll du body quand le menu est ouvert
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  // 2) Ferme le menu automatiquement quand la route change
  //    → filet de sécurité si un lien n'appelle pas closeMenu
  useEffect(() => {
    closeMenu()
  }, [pathname])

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
