'use server'

import { Resend } from 'resend'

const TO_EMAIL = process.env.CONTACT_EMAIL_TO || 'mijoro.ei@email.com'

export async function sendContactMessage(formData) {
  const name = formData.get('name')?.toString().trim()
  const email = formData.get('email')?.toString().trim()
  const message = formData.get('message')?.toString().trim()

  // Validation
  if (!name || !email || !message) {
    return { error: 'Tous les champs sont requis.' }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Adresse email invalide.' }
  }
  if (message.length < 10) {
    return { error: 'Le message est trop court (minimum 10 caractères).' }
  }

  // Vérifier la clé AVANT d'instancier le client
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error('RESEND_API_KEY manquante dans .env.local')
    return { error: 'Configuration serveur incomplète.' }
  }

  const resend = new Resend(apiKey)

  try {
    // ⚠️ Le SDK retourne { data, error } — il ne lance PAS d'exception
    const { data, error } = await resend.emails.send({
      from: 'Portfolio <onboarding@resend.dev>',
      to: TO_EMAIL,
      replyTo: email,
      subject: `Nouveau message de ${name}`,
      text: `De : ${name} <${email}>\n\n${message}`,
    })

    // ✅ Vérification explicite de l'erreur
    if (error) {
      console.error('Erreur Resend :', error)
      return { error: `Erreur d'envoi : ${error.message || 'inconnue'}` }
    }

    console.log('Email envoyé :', data?.id)
    return { success: true }
  } catch (err) {
    // Filet de sécurité pour les erreurs réseau uniquement
    console.error('Erreur réseau :', err)
    return { error: "Erreur réseau lors de l'envoi." }
  }
}
