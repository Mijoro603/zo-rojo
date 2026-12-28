'use client'

import { useState, useEffect } from 'react'
import styles from './BackToTop.module.css'

const SCROLL_THRESHOLD = 400  // px — le bouton apparaît après ce scroll

export default function BackToTop() {
  const [visible, setVisible] = useState(false)

  /* oxlint-disable react/set-state-in-effect */
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SCROLL_THRESHOLD)

    onScroll() // vérifie au mount (cas où l'utilisateur arrive déjà scrollé)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  /* oxlint-enable react/set-state-in-effect */

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    })
  }

  if (!visible) return null

  return (
    <button
      type="button"
      onClick={scrollToTop}
      className={styles.button}
      aria-label="Retour en haut de la page"
      title="Retour en haut"
    >
      <span aria-hidden="true">↑</span>
    </button>
  )
}
