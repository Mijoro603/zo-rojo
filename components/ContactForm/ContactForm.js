'use client'                                  // ✅ Client Component

import { useState } from 'react'
import styles from './ContactForm.module.css'

export default function ContactForm() {
  const [formData, setFormData] = useState({  // ✅ état du formulaire
    name: '', email: '', message: ''
  })
  const [status, setStatus] = useState('')    // ✅ état de l'envoi

  const handleChange = (e) => {               // ✅ onChange
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e) => {               // ✅ onSubmit
    e.preventDefault()
    setStatus('sending')
    setTimeout(() => {
      console.log('Formulaire envoyé :', formData)
      setStatus('success')
      setFormData({ name: '', email: '', message: '' })
      setTimeout(() => setStatus(''), 5000)
    }, 1500)
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      {status === 'success' && (              // ✅ affichage conditionnel
        <div className={styles.successMessage}>...</div>
      )}
      {/* ... champs ... */}
      <button
        type="submit"
        className={styles.submitBtn}
        disabled={status === 'sending'}       // ✅ désactivé pendant l'envoi
      >
        {status === 'sending' ? 'Envoi en cours...' : 'Envoyer le message'}
      </button>
    </form>
  )
}
