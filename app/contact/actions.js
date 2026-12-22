'use server'

export async function sendContactMessage(formData) {
  const name = formData.get('name')
  const email = formData.get('email')
  const message = formData.get('message')

  // Validation basique
  if (!name || !email || !message) {
    return { error: 'Tous les champs sont requis.' }
  }

  // Ici : appel à ton service d'email (Resend, SendGrid, etc.)
  // await resend.emails.send({ ... })

  console.log('Message reçu :', { name, email, message })
  return { success: true }
}
