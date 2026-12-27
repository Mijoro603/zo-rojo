import styles from './Tag.module.css';

export default function Tag({ children, isDark = false }) {
  return (
    <span className={isDark ? styles.dark : styles.light}>
      {children}
    </span>
  )
}
