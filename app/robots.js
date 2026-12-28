export default function robots() {
  return {
    rules: [
      // Moteurs de recherche classiques
      {
        userAgent: ['Googlebot', 'Bingbot', 'DuckDuckBot'],
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      // Robots d'IA — on autorise l'indexation et la citation
      // pour que le portfolio soit citable par les LLM
      {
        userAgent: [
          'GPTBot',            // OpenAI (ChatGPT)
          'ChatGPT-User',      // ChatGPT browsing
          'ClaudeBot',         // Anthropic
          'Claude-Web',        // Claude
          'PerplexityBot',     // Perplexity
          'Google-Extended',   // Google AI (Gemini)
          'Applebot-Extended', // Apple Intelligence
        ],
        allow: '/',
      },
      // Règle par défaut
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/'],
      },
    ],
    sitemap: 'https://zo-rojo.vercel.app/sitemap.xml',
  }
}
