'use client'

import { useState } from 'react'
import styles from './ToggleDetails.module.css'

export default function ToggleDetails({ children }) {
  const [show, setShow] = useState(false)

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        onClick={() => setShow((s) => !s)}
        aria-expanded={show}
      >
        {show ? 'Masquer les détails' : 'Voir les détails'}
      </button>

      {show && <div className={styles.content}>{children}</div>}
    </div>
  )
}
