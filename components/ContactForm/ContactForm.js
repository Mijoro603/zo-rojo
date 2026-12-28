'use client'

import { useState } from 'react'
import styles from './ContactForm.module.css'
import { sendContactMessage } from '@/app/contact/actions'

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    facebook: '',
    message: '',
  })
  const [status, setStatus] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    setErrorMessage('')

    const fd = new FormData()
    fd.append('name', formData.name)
    fd.append('phone', formData.phone)
    fd.append('facebook', formData.facebook)
    fd.append('message', formData.message)

    const result = await sendContactMessage(fd)

    if (result.success) {
      setStatus('success')
      setFormData({ name: '', phone: '', facebook: '', message: '' })
      setTimeout(() => setStatus(''), 5000)
    } else {
      setStatus('error')
      setErrorMessage(result.error || 'Erreur inconnue')
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      {status === 'success' && (
        <div className={styles.successMessage}>
          ✅ Message envoyé ! Je te recontacte rapidement.
        </div>
      )}

      {status === 'error' && (
        <div className={styles.errorMessage}>❌ {errorMessage}</div>
      )}

      <div className={styles.formGroup}>
        <label htmlFor="name">Nom *</label>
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
        <label htmlFor="phone">Téléphone / WhatsApp</label>
        <input
          type="tel"
          id="phone"
          name="phone"
          placeholder="+261 34 00 000 00"
          value={formData.phone}
          onChange={handleChange}
          disabled={status === 'sending'}
        />
        <small className={styles.hint}>
          Recommandé — moyen le plus rapide de te répondre
        </small>
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="facebook">Facebook</label>
        <input
          type="text"
          id="facebook"
          name="facebook"
          placeholder="https://facebook.com/ton-profil ou ton nom"
          value={formData.facebook}
          onChange={handleChange}
          disabled={status === 'sending'}
        />
        <small className={styles.hint}>
          Alternative si tu préfères être contacté(e) par Messenger
        </small>
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="message">Message *</label>
        <textarea
          id="message"
          name="message"
          rows="5"
          placeholder="Décris ton projet ou ta question... et n'oublie pas de mentionner ton pays si possible"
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
