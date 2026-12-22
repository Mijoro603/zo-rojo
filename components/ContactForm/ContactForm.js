'use client'

import { useState } from 'react'
import styles from './ContactForm.module.css'
import { sendContactMessage } from '@/app/contact/actions'   // 🆕

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  })
  const [status, setStatus] = useState('')  // '' | 'sending' | 'success' | 'error'

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  // 🆕 async : on attend la Server Action
  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')

    // On construit un FormData à partir des valeurs contrôlées
    const fd = new FormData()
    fd.append('name', formData.name)
    fd.append('email', formData.email)
    fd.append('message', formData.message)

    // Appel de la Server Action (POST côté serveur, transparent pour nous)
    const result = await sendContactMessage(fd)

    if (result.success) {
      setStatus('success')
      setFormData({ name: '', email: '', message: '' })
      setTimeout(() => setStatus(''), 5000)
    } else {
      setStatus('error')
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      {status === 'success' && (
        <div className={styles.successMessage}>
          ✅ Message envoyé avec succès ! Je vous répondrai bientôt.
        </div>
      )}

      {status === 'error' && (
        <div className={styles.errorMessage}>
          ❌ Une erreur est survenue. Merci de réessayer.
        </div>
      )}

      <div className={styles.formGroup}>
        <label htmlFor="name">Nom</label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          required
          disabled={status === 'sending'}
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="email">Email</label>
        <input
          type="email"
          id="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          required
          disabled={status === 'sending'}
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          name="message"
          rows="5"
          value={formData.message}
          onChange={handleChange}
          required
          disabled={status === 'sending'}
        ></textarea>
      </div>

      <button
        type="submit"
        className={styles.submitBtn}
        disabled={status === 'sending'}
      >
        {status === 'sending' ? 'Envoi en cours...' : 'Envoyer le message'}
      </button>
    </form>
  )
}
