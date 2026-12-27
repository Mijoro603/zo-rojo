import styles from './page.module.css'
import FormationCard from '@/components/FormationCard/FormationCard'
import { getFormations } from '@/lib/data'

export const metadata = {
  title: 'Mes Formations',
  description:
    'Découvrez les parcours diplômants d\'OpenClassrooms que j\'ai suivis.',
}

export default function Formations() {
  const formations = getFormations()

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Mes Formations</h1>
      <p className={styles.description}>
        Découvrez les parcours diplômants d&apos;OpenClassrooms
      </p>

      <div className={styles.grid}>
        {formations.map((formation) => (
          <FormationCard key={formation.id} formation={formation} />
        ))}
      </div>
    </div>
  )
}
