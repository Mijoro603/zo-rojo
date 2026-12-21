export const projects = {
  portfolio: {
    title: 'Portfolio Personnel',
    slug: 'portfolio',
    summary: 'Site web moderne construit avec Next.js',
    description:
      'Un portfolio personnel moderne conçu avec Next.js 15, React et CSS Modules. Il présente mes projets, compétences et expériences professionnelles dans une interface élégante et responsive.',
    technologies: ['Next.js', 'React', 'CSS Modules'],
    github: 'https://github.com/votre-username/portfolio',
    demo: 'https://portfolio.example.com',
  },
  ecommerce: {
    title: 'App E-commerce',
    slug: 'ecommerce',
    summary: 'Application de vente en ligne avec panier',
    description:
      'Application de vente en ligne complète avec gestion du panier, des commandes, et paiement sécurisé. Le back-end repose sur Node.js et MongoDB.',
    technologies: ['React', 'Node.js', 'MongoDB'],
    github: 'https://github.com/votre-username/ecommerce',
    demo: 'https://ecommerce.example.com',
  },
  blog: {
    title: 'Blog Technique',
    slug: 'blog',
    summary: 'Blog personnel sur le développement web',
    description:
      'Blog technique personnel avec système de contenu en Markdown, optimisation SEO intégrée et déploiement automatique.',
    technologies: ['Next.js', 'Markdown', 'SEO'],
    github: 'https://github.com/votre-username/blog',
    demo: 'https://blog.example.com',
  },
}

export const projectList = Object.values(projects)
