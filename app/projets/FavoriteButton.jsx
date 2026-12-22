'use client'

import { useState, useEffect } from 'react'
import styles from './FavoriteButton.module.css'

export default function FavoriteButton({ projectSlug }) {
  const [isFavorite, setIsFavorite] = useState(false)

  // 1) Au mount : lire localStorage (côté client uniquement)
  useEffect(() => {
    const favorites = JSON.parse(localStorage.getItem('favorites') || '[]')
    setIsFavorite(favorites.includes(projectSlug))
  }, [projectSlug])

  // 2) Au clic : basculer + persister
  const toggle = () => {
    const favorites = JSON.parse(localStorage.getItem('favorites') || '[]')
    const next = isFavorite
      ? favorites.filter((slug) => slug !== projectSlug)
      : [...favorites, projectSlug]
    localStorage.setItem('favorites', JSON.stringify(next))
    setIsFavorite(!isFavorite)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`${styles.button} ${isFavorite ? styles.active : ''}`}
      aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      aria-pressed={isFavorite}
    >
      {isFavorite ? '★' : '☆'}
    </button>
  )
}
