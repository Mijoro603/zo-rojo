'use server'

import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

// L'email de destination (le tien). Mets-le aussi dans .env.local si tu
// veux le changer sans redéployer : CONTACT_EMAIL_TO=...
const TO_EMAIL = process.env.CONTACT_EMAIL_TO || 'razosalama12050@email.com'

export async function sendContactMessage(formData) {
  const name = formData.get('name')?.toString().trim()
  const email = formData.get('email')?.toString().trim()
  const message = formData.get('message')?.toString().trim()

  // Validation basique
  if (!name || !email || !message) {
    return { error: 'Tous les champs sont requis.' }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Adresse email invalide.' }
  }
  if (message.length < 10) {
    return { error: 'Le message est trop court (minimum 10 caractères).' }
  }

  // ⚠️ Si la clé manque, on renvoie une erreur explicite plutôt qu'un crash
  if (!process.env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY manquante dans .env.local')
    return { error: 'Configuration serveur incomplète.' }
  }

  try {
    await resend.emails.send({
      // ⚠️ onboarding@resend.dev fonctionne pour TESTER, mais uniquement
      //    vers ton propre email (celui du compte Resend).
      //    Pour envoyer vers n'importe qui, vérifie un domaine custom
      //    (ex: contact@mondomaine.com) dans le dashboard Resend.
      from: 'Portfolio <onboarding@resend.dev>',
      to: TO_EMAIL,
      replyTo: email,
      subject: `Nouveau message de ${name}`,
      text: `De : ${name} <${email}>\n\n${message}`,
    })

    return { success: true }
  } catch (err) {
    console.error('Erreur Resend :', err)
    return { error: "Erreur lors de l'envoi. Merci de réessayer." }
  }
}

/* 'use server'

import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendContactMessage(formData) {
  const name = formData.get('name')?.toString().trim()
  const email = formData.get('email')?.toString().trim()
  const message = formData.get('message')?.toString().trim()

  // Validation
  if (!name || !email || !message) {
    return { error: 'Tous les champs sont requis.' }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Email invalide.' }
  }
  if (message.length < 10) {
    return { error: 'Le message est trop court (min. 10 caractères).' }
  }

  try {
    await resend.emails.send({
      from: 'Portfolio <onboarding@resend.dev>',
      to: 'mijoro.ei@email.com',
      subject: `Nouveau message de ${name}`,
      text: `De : ${name} <${email}>\n\n${message}`,
    })
    return { success: true }
  } catch (err) {
    console.error('Erreur Resend :', err)
    return { error: 'Erreur lors de l\'envoi.' }
  }
}*/

/*
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

resend.emails.send({
  from: 'onboarding@resend.dev',
  to: 'mijoro.ei@gmail.com',
  subject: 'Hello World',
  html: '<p>Congrats on sending your <strong>first email</strong>!</p>'
});
*/
