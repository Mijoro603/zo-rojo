'use server'

const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL

export async function sendContactMessage(formData) {
  const name = formData.get('name')?.toString().trim()
  const phone = formData.get('phone')?.toString().trim() || ''
  const facebook = formData.get('facebook')?.toString().trim() || ''
  const message = formData.get('message')?.toString().trim()

  // Validation
  if (!name || !message) {
    return { error: 'Le nom et le message sont requis.' }
  }

  // Au moins un moyen de contact (téléphone OU facebook)
  if (!phone && !facebook) {
    return { error: 'Merci de laisser un numéro WhatsApp ou un contact Facebook.' }
  }

  if (message.length < 10) {
    return { error: 'Le message est trop court (minimum 10 caractères).' }
  }

  if (!APPS_SCRIPT_URL) {
    console.error('APPS_SCRIPT_URL manquante dans .env.local')
    return { error: 'Configuration serveur incomplète.' }
  }

  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, facebook, message }),
    })

    if (!res.ok) {
      console.error('Apps Script HTTP', res.status)
      return { error: "Erreur lors de l'envoi." }
    }

    const data = await res.json()

    if (!data.success) {
      console.error('Apps Script error :', data.error)
      return { error: "Erreur lors de l'enregistrement." }
    }

    return { success: true }
  } catch (err) {
    console.error('Erreur réseau :', err)
    return { error: "Erreur réseau. Vérifie ta connexion et réessaie." }
  }
}
