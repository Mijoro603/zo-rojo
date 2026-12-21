import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
      <h1 className="title">404 — Page non trouvée</h1>
      <p className="description" style={{ marginBottom: '2rem' }}>
        Désolé, cette page n&apos;existe pas.
      </p>
      <Link
        href="/"
        style={{
          display: 'inline-block',
          padding: '0.75rem 1.5rem',
          background: '#364AB0',
          color: 'white',
          borderRadius: '8px',
          textDecoration: 'none',
          fontWeight: 600,
        }}
      >
        Retour à l&apos;accueil
      </Link>
    </div>
  )
}
