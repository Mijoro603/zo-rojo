'use client'

import { useState } from 'react'
import styles from './Accordion.module.css'

export default function Accordion({
  title,
  subtitle,
  children,
  defaultOpen = false,
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className={styles.accordion}>
      <button
        type="button"
        className={styles.header}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <span className={styles.headerText}>
          <span className={styles.title}>{title}</span>
          {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
        </span>
        <span
          className={`${styles.icon} ${open ? styles.iconOpen : ''}`}
          aria-hidden="true"
        >
          ▾
        </span>
      </button>

      {open && <div className={styles.content}>{children}</div>}
    </div>
  )
}
