import { projects } from './data'

export default function ProjectDetails({ slug }) {
  const project = projects[slug]
  if (!project) return null

  return (
    <div>
      <p>{project.description}</p>
      <p>
        <strong>Technologies :</strong> {project.technologies.join(', ')}
      </p>
    </div>
  )
}
