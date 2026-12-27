# Nouvelle approche : Google Sheets + Apps Script

On abandonne Resend pour l'instant. On passe sur une architecture **plus simple** et **plus adaptée au contexte** (leads via WhatsApp/Facebook/téléphone, pas d'email à vérifier).

## 🏗️ Architecture

```
┌────────────────────┐    POST    ┌────────────────────┐    append    ┌──────────────┐
│  ContactForm       │──────────▶│  Server Action     │─────────────▶│  Google Sheet│
│  (Client Component)│            │  (fetch → webhook) │              │  « Leads »   │
└────────────────────┘            └────────┬───────────┘              └──────────────┘
                                            │
                                            ▼
                                  ┌────────────────────┐
                                  │  Apps Script       │
                                  │  Web App (webhook) │
                                  └────────────────────┘
```

**Avantages** :
- ✅ Aucune API key, aucun domaine, aucun service payant
- ✅ Tu vois les leads en direct dans un tableur Google
- ✅ Les visiteurs n'ont pas besoin d'email (WhatsApp/Facebook/phone)
- ✅ Notifications email possibles depuis Apps Script si tu veux

---

## 📋 Étape 1 — Créer le Google Sheet + Apps Script

### 1.1 — Créer le Sheet

1. Va sur [sheets.google.com](https://sheets.google.com)
2. **Blank spreadsheet** → nomme-le **`Portfolio Leads`**
3. Renomme l'onglet en bas en **`Leads`** (le code utilisera ce nom)

### 1.2 — Ouvrir l'éditeur Apps Script

Dans le Sheet : menu **Extensions → Apps Script**. Un nouvel onglet s'ouvre.

Efface le contenu de `Code.gs` et colle **exactement** ceci :

```javascript
/**
 * Webhook qui reçoit les leads du formulaire de contact.
 * Chaque POST ajoute une ligne dans l'onglet "Leads".
 */
function doPost(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Leads');

    // Crée l'onglet si absent
    if (!sheet) {
      sheet = ss.insertSheet('Leads');
    }

    // Ajoute les en-têtes au premier appel
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Date',
        'Nom',
        'Téléphone / WhatsApp',
        'Facebook',
        'Message',
      ]);
    }

    // Parse le JSON envoyé par le Server Action
    const data = JSON.parse(e.postData.contents);

    sheet.appendRow([
      new Date(),
      data.name || '',
      data.phone || '',
      data.facebook || '',
      data.message || '',
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * (Optionnel) Endpoint GET pour tester dans le navigateur.
 * Ouvre l'URL déployée dans un onglet → doit renvoyer { status: 'ok' }
 */
function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok' }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

### 1.3 — Déployer le Web App

1. Clique sur **Save** (icône disquette, en haut)
2. Bouton bleu **Deploy → New deployment**
3. Clique sur l'icône ⚙️ à côté de **Select type** → choisis **Web app**
4. Remplis :
   - **Description** : `Lead capture webhook`
   - **Execute as** : `Me` *(ton compte Google)*
   - **Who has access** : **`Anyone`** ⚠️ (important — sans ça, le POST depuis ton site sera refusé)
5. Clique **Deploy**
6. Autorise l'accès si Google demande (*Advanced → Go to [nom] (unsafe) → Allow*)
7. **Copie l'URL** affichée : elle ressemble à  
   `https://script.google.com/macros/s/AKfycb.../exec`

> ⚠️ **Garde cette URL secrète**. Quiconque l'a peut ajouter des lignes à ton Sheet. Ce n'est pas critique pour un formulaire de contact, mais évite de la partager publiquement.

### 1.4 — Tester le webhook (optionnel)

Colle l'URL dans un onglet du navigateur. Tu dois voir :

```json
{"status":"ok"}
```

Si tu vois une page d'erreur → l'accès n'est pas sur `Anyone`. Reprends l'étape 1.3.

---

## 📋 Étape 2 — Ajouter l'URL au `.env.local`

À la racine du projet (à côté de `package.json`) :

```bash
# .env.local
APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycb.../exec
```

On supprime `RESEND_API_KEY` et `CONTACT_EMAIL_TO`, ils ne servent plus.

⚠️ **Redémarre** `npm run dev` après (Ctrl+C puis `npm run dev`).

---

## 📋 Étape 3 — Adapter la Server Action

📄 **`app/contact/actions.js`** *(remplace tout)*

```js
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
```

---

## 📋 Étape 4 — Adapter le formulaire

📄 **`components/ContactForm/ContactForm.js`** *(remplace tout)*

```jsx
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
          placeholder="Décris ton projet ou ta question..."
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
```

### Ajout dans `ContactForm.module.css`

```css
.hint {
  display: block;
  margin-top: 0.25rem;
  font-size: 0.8rem;
  color: #888;
}

.errorMessage {
  background: #f8d7da;
  color: #721c24;
  padding: 1rem;
  border-radius: 8px;
  margin-bottom: 1.5rem;
  border: 1px solid #f5c6cb;
}
```

---

## 🧪 Étape 5 — Tester

1. `npm run dev` (**redémarré** pour charger `APPS_SCRIPT_URL`)
2. Ouvre http://localhost:3000/contact
3. Remplis :
   - **Nom** : `Test`
   - **Téléphone** : `+261 34 00 000 00`
   - **Message** : `Ceci est un test du formulaire de contact.`
4. Clique **Envoyer le message**
5. ✅ Message vert dans le formulaire
6. **Ouvre ton Google Sheet** → ligne ajoutée dans l'onglet `Leads` 🎉

### Si ça ne marche pas

| Symptôme | Cause | Correction |
|---|---|---|
| `❌ Configuration serveur incomplète` | `APPS_SCRIPT_URL` pas chargée | Vérifie `.env.local` + **redémarre** |
| `❌ Erreur lors de l'enregistrement` | Apps Script a retourné `{success: false}` | Regarde l'onglet **Exécutions** dans Apps Script → voir l'erreur |
| `❌ Erreur réseau` | URL invalide ou accès `Anyone` oublié | Reprends l'étape 1.3, teste l'URL dans un onglet |
| Rien ne se passe | Server Action pas appelée | Vérifie l'import `@/app/contact/actions` |

---

## 📝 Commits — messages

```bash
# Commit 1 — Nettoyage Resend
git rm app/contact/actions.js 2>/dev/null || true
git add app/contact/actions.js
git commit -F- <<'EOF'
refactor(contact): remplace Resend par un webhook Apps Script

Abandon de Resend (restrictions du domaine de test, complexité
de vérification DNS). On passe sur Google Sheets + Apps Script,
plus simple et adapté aux leads (WhatsApp / Facebook / téléphone)
sans dépendance à un compte email.

- `actions.js` : fetch vers `APPS_SCRIPT_URL` (env var), envoie
  un JSON au webhook
- Suppression de la dépendance `resend` (à faire dans un commit
  séparé avec `npm uninstall resend`)
EOF

# Commit 2 — Form adapté
git add components/ContactForm/ContactForm.js components/ContactForm/ContactForm.module.css
git commit -F- <<'EOF'
feat(contact): formulaire adapté aux leads (WhatsApp / Facebook)

Remplace le champ email par deux options de contact plus adaptées
au contexte local :

- `phone` : téléphone / WhatsApp (recommandé)
- `facebook` : profil ou nom Facebook (optionnel)

Validation côté serveur : au moins un des deux est requis.
Ajout des placeholders et hints pour guider l'utilisateur.
Ajout de `.errorMessage` et `.hint` dans le CSS module.
EOF

# Commit 3 — Désinstaller Resend
npm uninstall resend
git add package.json package-lock.json
git commit -m "chore(deps): retire resend (remplacé par Apps Script)"
```

---

## 🎁 Bonus — notification email à chaque lead (optionnel)

Dans Apps Script, ajoute cette fonction et **change le déclencheur** : au lieu de recevoir juste dans le Sheet, tu peux aussi recevoir un email à chaque lead.

```javascript
// À la fin de doPost, avant le `return`, ajoute :
MailApp.sendEmail({
  to: 'ton-email@gmail.com',
  subject: `Nouveau lead : ${data.name}`,
  body: `Nom: ${data.name}\nTéléphone: ${data.phone}\nFacebook: ${data.facebook}\n\n${data.message}`,
});
```

Ça utilise **le compte Google** lui-même pour envoyer — aucune clé API, aucune limite de domaine. 100 emails/jour gratuits avec un compte Gmail.

---

## 🎯 Résumé

| Élément | Statut |
|---|---|
| Google Sheet créé | 🔧 à faire (étape 1.1) |
| Apps Script déployé (accès `Anyone`) | 🔧 à faire (étape 1.3) |
| `APPS_SCRIPT_URL` dans `.env.local` | 🔧 à faire (étape 2) |
| `actions.js` + `ContactForm.js` adaptés | ✅ code fourni |
| Resend supprimé | ✅ à faire (commit 3) |

Dis-moi quand tu as fini l'étape 1 (Sheet + Apps Script) et je t'accompagne pour le test. 🚀

---

---

Le code HTTP **401** envoyé par Apps Script signifie que la requête est bien arrivée chez Google, mais qu'elle a été **refusée pour des raisons d'autorisation** — ce n'est ni un problème de code dans `actions.js`, ni un problème d'URL invalide. C'est presque toujours lié à la **configuration du déploiement** dans Apps Script.

Voici la procédure exacte à suivre pour corriger ça.

---

## ✅ Étape 1 — Vérifier les deux réglages critiques du déploiement

Retourne dans l'éditeur Apps Script (Extensions → Apps Script), puis clique sur **Deploy → Manage deployments**.

Clique sur l'icône ✏️ (Edit) à côté de ton déploiement actif. Les deux champs suivants doivent être réglés exactement comme ceci :

| Champ | Valeur obligatoire | Pourquoi |
|---|---|---|
| **Execute as** | **`Me`** (ton adresse email) | Le script s'exécute avec tes droits pour écrire dans le Sheet |
| **Who has access** | **`Anyone`** (⚠️ pas « Anyone with a Google account ») | Ton serveur Next.js n'envoie aucun cookie de connexion Google → il doit pouvoir appeler sans authentification |

C'est le point le plus fréquent : si l'accès est sur « Anyone with a Google account » ou « Only myself », les requêtes sans jeton OAuth sont systématiquement rejetées avec un **401**.

> 💡 Si tu ne vois pas l'option « Anyone », c'est que « Execute as » n'est pas réglé sur « Me ». Commence par changer « Execute as », puis rouvre le menu « Who has access » : l'option apparaît.

---

## ✅ Étape 2 — Créer un NOUVEAU déploiement (pas juste sauvegarder)

C'est le deuxième piège classique. Modifier les réglages dans un déploiement existant ne suffit pas toujours : l'ancienne version reste active et continue de renvoyer 401.

1. Dans **Manage deployments**, clique sur **New deployment**
2. Type : **Web app**
3. Remplis :
   - **Description** : `Lead capture webhook v2`
   - **Execute as** : `Me`
   - **Who has access** : `Anyone`
4. Clique **Deploy**, puis **Authorize access** si Google demande
5. **Copie la nouvelle URL** (elle se termine par `/exec`)

---

## ✅ Étape 3 — Vérifier que l'URL utilisée est bien la nouvelle

Dans ton `.env.local` à la racine, remplace `APPS_SCRIPT_URL` par l'URL **fraîchement copiée** :

```
APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycb.../exec
```

Deux vérifications importantes :

- L'URL doit se terminer par **`/exec`**, jamais par **`/dev`** (le `/dev` est une URL de test réservée au propriétaire et renvoie 401 à quiconque d'autre).
- Ne pas utiliser l'URL de la barre d'adresse de l'éditeur Apps Script : c'est une URL d'édition, pas l'URL du webhook.

---

## ✅ Étape 4 — Redémarrer le serveur Next.js

```bash
# Ctrl+C dans le terminal, puis :
npm run dev
```

Sans redémarrage, Next.js ne recharge pas `.env.local` : `APPS_SCRIPT_URL` reste l'ancienne valeur (ou `undefined`).

---

## 🧪 Test de validation (sans passer par ton formulaire)

Avant de retester le formulaire, vérifie que le webhook accepte bien une requête anonyme. Ouvre un terminal et lance :

```bash
curl -i -X POST "https://script.google.com/macros/s/AKfycb.../exec" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","phone":"+261340000000","facebook":"","message":"Test direct du webhook"}'
```

- ✅ Si tu vois **`HTTP/2 200`** suivi de `{"success":true}` → le webhook fonctionne, le problème venait bien du déploiement.
- ❌ Si tu vois **`HTTP/2 401`** → les permissions ne sont toujours pas sur `Anyone`. Reprends les étapes 1 et 2.
- ❌ Si tu vois **`HTTP/2 302`** (redirection vers une page de login Google) → même cause : accès non public.

Pense à vérifier ton Google Sheet après ce `curl` : une nouvelle ligne doit apparaître dans l'onglet `Leads`.

---

## 📝 Récapitulatif des causes possibles

| Symptôme | Cause | Correction |
|---|---|---|
| 401 systématique | Accès sur « Anyone with a Google account » ou « Only myself » | Repasser sur **`Anyone`** |
| 401 après modification | Ancien déploiement encore actif | Créer un **New deployment** (étape 2) |
| 401 avec une URL `/dev` | URL de test au lieu de `/exec` | Copier l'URL de la nouvelle deployment |
| 401 après redémarrage | `.env.local` pas rechargé | **Redémarrer** `npm run dev` |

Une fois ces quatre points validés, ton formulaire enverra bien les leads vers Google Sheets. 🎯

---

---

...

---

---

# Bug + centralisation des formations

Tu as deux problèmes à régler : **un bug dans ton code** et **la centralisation des données**. Je m'occupe des deux dans l'ordre.

---

## 🐛 Le bug — code mort après `notFound()`

Dans ton fichier, tu as :

```jsx
if (!formation) notFound()   // ⚠️ Ligne 1 : appelle notFound() qui THROW

// ⚠️ Ligne 2 : JAMAIS EXÉCUTÉE
if (!formation) {
  return (
    <div className={styles.container}>
      <h1>Formation non trouvée</h1>
      ...
    </div>
  )
}
```

### Pourquoi c'est un bug

`notFound()` de `next/navigation` **ne retourne pas** : elle **lève une erreur spéciale** (`NEXT_NOT_FOUND`) que Next.js intercepte pour afficher la page 404 (`app/not-found.js`). Donc :

1. Le premier `if` s'exécute → `notFound()` lève l'erreur
2. **Tout code après est mort** — jamais atteint
3. Si tu débugges, tu ne vois jamais le message « Formation non trouvée »

### Correction

**Supprime le second bloc** — il est redondant. Le `notFound()` suffit, et il déclenche **ta page 404 personnalisée** (`app/not-found.js`), ce qui est plus cohérent qu'un message ad hoc :

```jsx
if (!formation) notFound()   // ✅ suffit
```

> 💡 **Règle générale** : quand une fonction `throw` (comme `notFound()`, `redirect()`, `permanentRedirect()`), tout code qui suit dans le même bloc `if` est du code mort. Les linters TypeScript le signalent normalement (`unreachable code`), mais pas toujours en JavaScript pur.

---

## ⚠️ Note sur le nom du fichier

Tu parles de `trainings.json` mais ton code sample utilise `formations.json`. Je choisis **`formations.json`** parce que :
- Le dossier est `app/formation/` (français)
- Tout le reste du projet est en français (`projets.json`, `a-propos`, `contact`…)
- Les composants utilisent `formations` partout

Si tu préfères `trainings.json`, remplace simplement le nom partout ci-dessous — mais reste cohérent.

---

## ✅ Étape 1 — Créer `data/formations.json`

📄 **`data/formations.json`** *(nouveau, à la racine du projet)*

J'unifie le schéma avec celui des projets (`shortDescription`, `longDescription`, `tags`, `image`, `featured`) :

```json
[
  {
    "id": 1,
    "slug": "integrateur-web",
    "title": "Intégrateur Web",
    "shortDescription": "Formation en Intégration Web",
    "longDescription": "Formation en Intégration Web. Apprenez à créer des sites web responsive et accessibles, en maîtrisant HTML, CSS et les bonnes pratiques d'accessibilité.",
    "image": "https://placehold.co/800x500/png",
    "tags": ["Bac +2", "9 mois"],
    "featured": true
  },
  {
    "id": 2,
    "slug": "testeur-logiciel",
    "title": "Testeur Logiciel",
    "shortDescription": "Formation en Test Logiciel",
    "longDescription": "Formation en Test Logiciel. Assurez la qualité des applications avant leur mise en production, en apprenant les techniques de tests manuels et automatisés.",
    "image": "https://placehold.co/800x500/png",
    "tags": ["Bac +2", "9 mois"],
    "featured": true
  },
  {
    "id": 3,
    "slug": "developpeur-low-code",
    "title": "Développeur Low-Code",
    "shortDescription": "Formation en Développement Low-Code",
    "longDescription": "Formation en Développement Low-Code. Créez des applications rapidement sans coder (ou presque), en utilisant les plateformes no-code/low-code les plus demandées.",
    "image": "https://placehold.co/800x500/png",
    "tags": ["Bac +2", "6 mois"],
    "featured": false
  }
]
```

### Ce qui change par rapport à l'ancien format

| Avant (dans `page.js`) | Après (dans le JSON) |
|---|---|
| `description` (court) | `shortDescription` (court) |
| `description` (long, dans `[slug]`) | `longDescription` (long) |
| `details: ["Bac +2", "9 mois"]` | `tags: ["Bac +2", "9 mois"]` |
| `tags` (liste) + `details` (détail) : 2 noms pour la même chose | `tags` unifié partout |
| `image: "/images/integrateur.jpg"` | `image: "https://placehold.co/..."` |

> ⚠️ J'ai remplacé les chemins locaux `/images/integrateur.jpg` par un placeholder. **Si tu as les vraies images dans `public/images/`**, remets-les (`"/images/integrateur.jpg"`). Sinon, tu auras une icône d'image cassée dans le navigateur.

---

## ✅ Étape 2 — Mettre à jour `app/formation/page.js` (liste)

📄 **`app/formation/page.js`** *(remplace tout)*

```jsx
import Link from 'next/link'
import styles from './page.module.css'
import formationsData from '@/data/formations.json'

export default function Formations() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Mes Formations</h1>
      <p className={styles.description}>
        Découvrez les parcours diplômants d&apos;OpenClassrooms
      </p>

      <div className={styles.grid}>
        {formationsData.map((formation) => (
          <Link
            href={`/formation/${formation.slug}`}
            key={formation.id}
            className={styles.card}
          >
            <div className={styles.imageWrapper}>
              <img
                src={formation.image}
                alt={formation.title}
                className={styles.image}
              />
            </div>
            <div className={styles.content}>
              <h2>{formation.title}</h2>
              <p>{formation.shortDescription}</p>
              <div className={styles.tags}>
                {formation.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <span className={styles.viewMore}>Voir la formation →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
```

**Changements** :
- Import du JSON via `@/data/formations.json`
- `key={formation.id}` (plus robuste que `slug`)
- `shortDescription` au lieu de `description`
- Ajout de l'image en haut de la carte (aligné avec la page `/projets`)

---

## ✅ Étape 3 — Mettre à jour `app/formation/page.module.css`

📄 **`app/formation/page.module.css`** *(remplace tout — nettoie aussi le `.card` dupliqué)*

```css
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 4rem 2rem;
}

.title {
  font-size: 3rem;
  font-weight: 700;
  margin-bottom: 1rem;
  color: #333;
}

.description {
  font-size: 1.25rem;
  color: #666;
  margin-bottom: 3rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
}

.card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  text-decoration: none;
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
}

.card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.15);
}

.imageWrapper {
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #f0f0f0;
}

.image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.content {
  padding: 2rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.card h2 {
  font-size: 1.5rem;
  margin-bottom: 0.75rem;
  color: #364AB0;
}

.card p {
  color: #666;
  margin-bottom: 1.5rem;
  line-height: 1.6;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tags span {
  background: #f0f0f0;
  padding: 0.375rem 0.75rem;
  border-radius: 20px;
  font-size: 0.875rem;
  color: #555;
}

.viewMore {
  display: inline-block;
  margin-top: auto;
  padding-top: 1rem;
  color: #364AB0;
  font-weight: 600;
}
```

> 💡 Au passage, j'ai **fusionné les deux blocs `.card`** qui étaient dupliqués dans ton fichier (un au début, un à la fin avec juste `text-decoration: none; color: inherit; cursor: pointer;`). Un seul bloc `.card` propre vaut mieux que deux blocs qui se surchargent partiellement.

---

## ✅ Étape 4 — Mettre à jour `app/formation/[slug]/page.js`

📄 **`app/formation/[slug]/page.js`** *(remplace tout — avec le bug corrigé et `generateStaticParams`)*

```jsx
import { notFound } from 'next/navigation'
import styles from './page.module.css'
import formationsData from '@/data/formations.json'

// 🆕 Pré-génère les pages de détail au build (même pattern que projets)
export function generateStaticParams() {
  return formationsData.map((formation) => ({
    slug: formation.slug,
  }))
}

export default async function FormationDetail({ params }) {
  const { slug } = await params

  // Le JSON est un TABLEAU → on cherche par slug
  const formation = formationsData.find((f) => f.slug === slug)

  // ✅ Bug corrigé : notFound() seul suffit (le bloc manuel était mort)
  if (!formation) notFound()

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{formation.title}</h1>
        <p className={styles.description}>{formation.longDescription}</p>
      </div>

      <div className={styles.content}>
        <div className={styles.imageWrapper}>
          <img
            src={formation.image}
            alt={formation.title}
            className={styles.image}
          />
        </div>

        <div className={styles.details}>
          <h2>Détails</h2>
          <div className={styles.technologies}>
            {formation.tags.map((tag) => (
              <span key={tag} className={styles.tech}>
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
```

**Changements clés** :
- Import de `formationsData` depuis le JSON
- `find()` au lieu de l'accès indexé `formations[slug]`
- **Bug corrigé** : suppression du second `if (!formation) return (...)` (code mort)
- `longDescription` au lieu de `description`
- `tags` au lieu de `details`
- `generateStaticParams()` ajoutée
- `<img>` avec la vraie image au lieu du placeholder

---

## ✅ Étape 5 — Ajouter les styles d'image dans `app/formation/[slug]/page.module.css`

📄 **`app/formation/[slug]/page.module.css`** — remplace le bloc `.imageWrapper` / `.imagePlaceholder` par :

```css
.imageWrapper {
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  background: #f0f0f0;
}

.image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
```

Supprime la règle `.imagePlaceholder` devenue inutile.

---

## 🧪 Étape 6 — Tester

```bash
npm run dev
```

### Tests manuels

| URL | Attendu |
|---|---|
| `/formation` | 3 cartes avec images, titres, tags, « Voir la formation → » |
| `/formation/integrateur-web` | Titre, `longDescription`, image, tags `Bac +2` et `9 mois` |
| `/formation/testeur-logiciel` | Idem |
| `/formation/developpeur-low-code` | Idem |
| `/formation/inexistant` | **Page 404 personnalisée** (`app/not-found.js`) — pas de message « Formation non trouvée » |
| Clic sur une carte depuis `/formation` | Navigation fonctionne |

### Build de production

```bash
npm run build
```

Tu dois voir :

```
Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /a-propos
├ ○ /contact
├ ○ /formation
├ ● /formation/[slug]              ← 🎉 passé de ƒ à ●
│   ├ /formation/integrateur-web
│   ├ /formation/testeur-logiciel
│   └ /formation/developpeur-low-code
├ ○ /projets
└ ● /projets/[slug]
    ├ /projets/taskflow-app
    ├ /projets/weather-now
    ├ /projets/recipe-box
    └ /projets/portfolio-v1

○  (Static)  prerendered as static content
●  (SSG)     prerendered as static HTML (uses generateStaticParams)
ƒ  (Dynamic) server-rendered on demand
```

**Les deux routes `[slug]` sont maintenant en `● (SSG)`** — cohérent avec les projets. 🎉

---

## 📝 Commits — 2 commits atomiques

### Commit 1 — Extraction des données formations

```bash
git add data/formations.json
git commit -F- <<'EOF'
refactor(data): extraction des formations dans data/formations.json

Crée `data/formations.json` comme source unique de vérité pour les
formations, avec un schéma aligné sur celui des projets :

- id, slug, title
- shortDescription (liste) + longDescription (détail)
- image (URL placeholder ou locale)
- tags (niveau + durée)
- featured

Remplace les données locales dupliquées dans `app/formation/page.js`
et `app/formation/[slug]/page.js`.
EOF
```

### Commit 2 — Adaptation des pages + correction du bug

```bash
git add app/formation/page.js app/formation/page.module.css \
        app/formation/[slug]/page.js app/formation/[slug]/page.module.css
git commit -F- <<'EOF'
feat(formation): liste et détail consomment data/formations.json

Les pages `/formation` et `/formation/[slug]` importent désormais le
JSON centralisé, avec un schéma aligné sur les projets.

- `app/formation/page.js` :
  - import `formationsData from '@/data/formations.json'`
  - `<img>` en haut de chaque carte
  - `key={formation.id}` (plus robuste que `slug`)
  - `shortDescription` et `tags` (schéma unifié)
- `app/formation/page.module.css` :
  - nouveaux blocs `.imageWrapper`, `.image`, `.content`
  - fusion des deux règles `.card` dupliquées en une seule
  - `.card { overflow: hidden }` pour le border-radius des images
  - `.viewMore { margin-top: auto }` pour l'alignement en bas
- `app/formation/[slug]/page.js` :
  - import `formationsData`, `.find()` par slug
  - `longDescription`, `tags`, `<img>` réel
  - **bug** : suppression du bloc `if (!formation) { return ... }`
    qui suivait `notFound()` — code mort car `notFound()` throw
  - ajout de `generateStaticParams()` → 3 pages pré-rendues au build
- `app/formation/[slug]/page.module.css` :
  - `.imageWrapper` + `.image` remplacent `.imagePlaceholder`
EOF
```

---

## 📊 Récapitulatif final

| Élément | Avant | Après |
|---|---|---|
| `data/formations.json` | ❌ n'existait pas | ✅ créé |
| `app/formation/page.js` | Données en dur | ✅ import JSON |
| `app/formation/[slug]/page.js` | Objet en dur + bug | ✅ import JSON + bug corrigé + SSG |
| `app/formation/page.module.css` | `.card` dupliqué, pas d'image | ✅ nettoyé, image supportée |
| `app/formation/[slug]/page.module.css` | `.imagePlaceholder` | ✅ `.image` réelle |
| `generateStaticParams()` | ❌ absent | ✅ 3 pages pré-rendues |
| Bug `notFound()` + code mort | ⚠️ présent | ✅ corrigé |

Ton projet est maintenant **totalement centralisé** : `projets` et `formations` suivent le **même pattern** (JSON source unique + SSG + schéma cohérent). Ajouter un projet ou une formation = éditer un seul fichier JSON. 🎯

---

## 💡 Améliorations futures (optionnel)

Deux idées si tu veux continuer sur cette lancée :

1. **Créer `components/ProjectCard/` et `components/FormationCard/`** — les deux pages liste partagent 90 % du code (image + titre + description + tags + lien). Un composant `Card` générique réutilisable éviterait la duplication.
2. **Créer `lib/data.js`** qui exporte `getProjects()`, `getProjectBySlug(slug)`, `getFeaturedProjects()`, `getFormations()`, etc. — utile quand tu auras des filtres ou des pages « projets featured » sur l'accueil.

Mais pour l'instant, la structure est propre et fonctionnelle. Bien joué ! 🚀

---

---

# Ce qui a été oublié : les métadonnées (title + description)

Tu as raison, la centralisation est complète. En revanche, **il manque un élément important** : chaque page a actuellement le **même titre** ("Portfolio de Zo Rojo" défini dans `app/layout.js`) et la **même description**. Aucune page ne surcharge les métadonnées, et les pages de détail ne génèrent pas leur titre dynamique.

C'est exactement ce que tu veux ajouter. Voici le plan complet.

---

## 🎯 Approche recommandée : `title.template` dans le layout

Plutôt que de répéter `" | Portfolio de Zo Rojo"` dans chaque page, on le met **une seule fois** dans le layout racine. Chaque page définit juste son titre court.

### Étape 1 — Mettre à jour `app/layout.js`

📄 **`app/layout.js`** *(modifie uniquement le bloc `metadata`)*

```js
export const metadata = {
  title: {
    default: 'Portfolio de Zo Rojo',
    template: '%s | Portfolio de Zo Rojo',
  },
  description: 'Développeur web passionné par React et Next.js',
}
```

**Comment ça marche** :
- Une page qui définit `title: 'Mes Projets'` → devient `'Mes Projets | Portfolio de Zo Rojo'`
- Une page qui ne définit rien → utilise `'Portfolio de Zo Rojo'` (le `default`)
- Le `template` s'applique à toutes les **sous-pages** (pas à la page qui définit le layout)

---

## 📄 Étape 2 — Metadata des pages statiques

### `app/page.js` (accueil)

```js
export const metadata = {
  title: {
    absolute: 'Portfolio de Zo Rojo | Développeur Web Full-Stack',
  },
  description:
    'Découvrez le portfolio de Zo Rojo, développeur web spécialisé en React, Next.js et Node.js.',
}
```

> 💡 `absolute` empêche le `template` de s'appliquer — la page d'accueil garde son titre complet.

### `app/projets/page.js`

```js
import Link from 'next/link'
import styles from './page.module.css'
import projectsData from '@/data/projects.json'
import Tag from '@/components/Tag/Tag'

export const metadata = {
  title: 'Mes Projets',
  description:
    'Découvrez les projets sur lesquels j\'ai travaillé : applications web, API, outils.',
}

export default function Projects() {
  // ... code inchangé
}
```

### `app/formation/page.js`

```js
import Link from 'next/link'
import styles from './page.module.css'
import formationsData from '@/data/formations.json'

export const metadata = {
  title: 'Mes Formations',
  description:
    'Découvrez les parcours diplômants d\'OpenClassrooms que j\'ai suivis.',
}

export default function Formations() {
  // ... code inchangé
}
```

### `app/a-propos/page.js`

```js
import styles from './page.module.css'

export const metadata = {
  title: 'À propos',
  description:
    'Développeur web passionné, spécialisé dans l\'écosystème React et Next.js.',
}

export default function About() {
  // ... code inchangé
}
```

### `app/contact/page.js`

```js
import styles from './page.module.css'
import ContactForm from '@/components/ContactForm/ContactForm'

export const metadata = {
  title: 'Contact',
  description:
    'Une question ? Un projet ? N\'hésitez pas à me contacter via le formulaire.',
}

export default function Contact() {
  // ... code inchangé
}
```

---

## 📄 Étape 3 — Metadata **dynamique** des pages `[slug]`

Pour les pages dynamiques, on ne peut pas utiliser `export const metadata` (car la valeur dépend du slug). On utilise à la place **`generateMetadata()`**.

### `app/projets/[slug]/page.js`

```js
import { notFound } from 'next/navigation'
import styles from './page.module.css'
import projectsData from '@/data/projects.json'

export function generateStaticParams() {
  return projectsData.map((project) => ({
    slug: project.slug,
  }))
}

// 🆕 Génère les metadata à partir du projet trouvé
export async function generateMetadata({ params }) {
  const { slug } = await params
  const project = projectsData.find((p) => p.slug === slug)

  if (!project) {
    return {
      title: 'Projet non trouvé',
      description: 'Ce projet n\'existe pas ou a été supprimé.',
    }
  }

  return {
    title: project.title,
    description: project.shortDescription,
    openGraph: {
      title: project.title,
      description: project.shortDescription,
      images: [project.image],
    },
  }
}

export default async function ProjectDetail({ params }) {
  const { slug } = await params
  const project = projectsData.find((p) => p.slug === slug)

  if (!project) notFound()

  return (
    // ... code inchangé
  )
}
```

### `app/formation/[slug]/page.js`

```js
import { notFound } from 'next/navigation'
import styles from './page.module.css'
import formationsData from '@/data/formations.json'

export function generateStaticParams() {
  return formationsData.map((formation) => ({
    slug: formation.slug,
  }))
}

// 🆕 Génère les metadata à partir de la formation trouvée
export async function generateMetadata({ params }) {
  const { slug } = await params
  const formation = formationsData.find((f) => f.slug === slug)

  if (!formation) {
    return {
      title: 'Formation non trouvée',
      description: 'Cette formation n\'existe pas ou a été supprimée.',
    }
  }

  return {
    title: formation.title,
    description: formation.shortDescription,
    openGraph: {
      title: formation.title,
      description: formation.shortDescription,
      images: [formation.image],
    },
  }
}

export default async function FormationDetail({ params }) {
  const { slug } = await params
  const formation = formationsData.find((f) => f.slug === slug)

  if (!formation) notFound()

  return (
    // ... code inchangé
  )
}
```

> 💡 **`shortDescription`** est parfait pour le meta `description` : c'est un texte court (~150-160 caractères), exactement la longueur recommandée par Google.

---

## 🧪 Étape 4 — Vérifier dans le navigateur

```bash
npm run dev
```

Puis **clic droit → Afficher le code source** (ou Ctrl+U) sur chaque page. Vérifie la balise `<title>` et `<meta name="description">` :

| URL | `<title>` attendu |
|---|---|
| `/` | `Portfolio de Zo Rojo \| Développeur Web Full-Stack` |
| `/projets` | `Mes Projets \| Portfolio de Zo Rojo` |
| `/projets/taskflow-app` | `TaskFlow - Gestionnaire de tâches \| Portfolio de Zo Rojo` |
| `/formation` | `Mes Formations \| Portfolio de Zo Rojo` |
| `/formation/integrateur-web` | `Intégrateur Web \| Portfolio de Zo Rojo` |
| `/a-propos` | `À propos \| Portfolio de Zo Rojo` |
| `/contact` | `Contact \| Portfolio de Zo Rojo` |

Et la `<meta name="description">` :

| URL | Description attendue |
|---|---|
| `/projets/taskflow-app` | `Application de gestion de tâches avec système de priorités` (le `shortDescription` du JSON) |
| `/formation/integrateur-web` | `Formation en Intégration Web` (le `shortDescription` du JSON) |

Après `npm run build`, tu peux aussi vérifier que les `<title>` et `<meta>` sont bien dans le HTML généré statiquement — donc **crawlables par Google sans JavaScript**. 🎯

---

## 🎁 Bonus — Section « Projets featured » sur l'accueil

L'exercice mentionne aussi (dans la partie « À vous de jouer ») :

> *« ajoutant une section Projets qui affichera les projets mis en avant »*

On a le champ `featured: true` dans `data/projects.json` justement pour ça. Voici l'ajout sur `app/page.js` :

```js
import Link from 'next/link'
import styles from "./page.module.css"
import Tag from "../components/Tag/Tag"
import projectsData from '@/data/projects.json'

const technologies = [
  "React",
  "Next.js",
  "Node.js",
  "TypeScript",
  "Tailwind CSS",
]

export const metadata = {
  title: {
    absolute: 'Portfolio de Zo Rojo | Développeur Web Full-Stack',
  },
  description:
    'Découvrez le portfolio de Zo Rojo, développeur web spécialisé en React, Next.js et Node.js.',
}

export default function Home() {
  const featuredProjects = projectsData.filter((p) => p.featured)

  return (
    <>
      <div className={styles.hero}>
        {/* ... code existant inchangé ... */}
      </div>

      <section className="container">
        <h2 className={styles.sectionTitle}>Projets mis en avant</h2>
        <div className={styles.featuredGrid}>
          {featuredProjects.map((project) => (
            <Link
              key={project.id}
              href={`/projets/${project.slug}`}
              className={styles.featuredCard}
            >
              <div className={styles.featuredImageWrapper}>
                <img
                  src={project.image}
                  alt={project.title}
                  className={styles.featuredImage}
                />
              </div>
              <h3>{project.title}</h3>
              <p>{project.shortDescription}</p>
              <div className={styles.featuredTags}>
                {project.tags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
```

Et les styles associés dans **`app/page.module.css`** :

```css
.sectionTitle {
  font-size: 2rem;
  font-weight: 700;
  color: #364AB0;
  margin-bottom: 2rem;
  text-align: center;
}

.featuredGrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
}

.featuredCard {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
}

.featuredCard:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.15);
}

.featuredImageWrapper {
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-radius: 8px;
  margin-bottom: 1rem;
  background: #f0f0f0;
}

.featuredImage {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.featuredCard h3 {
  font-size: 1.25rem;
  margin-bottom: 0.5rem;
  color: #364AB0;
}

.featuredCard p {
  color: #666;
  margin-bottom: 1rem;
  line-height: 1.5;
  flex-grow: 1;
}

.featuredTags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
```

> ⚠️ La section n'est **pas** demandée explicitement dans la consigne (« À vous de jouer ») — c'est un bonus facultatif. Mais c'est une bonne démonstration de ce que permet la centralisation : le champ `featured` du JSON devient utile.

---

## 📝 Commits — 2 commits atomiques

### Commit 1 — Métadonnées de toutes les pages

```bash
git add app/layout.js app/page.js app/projets/page.js app/projets/[slug]/page.js \
        app/formation/page.js app/formation/[slug]/page.js \
        app/a-propos/page.js app/contact/page.js
git commit -F- <<'EOF'
feat(seo): ajoute les métadonnées par page (title + description)

Chaque page définit désormais son propre titre et sa description
pour le SEO, via `metadata` (pages statiques) ou `generateMetadata`
(pages dynamiques).

- `app/layout.js` :
  - `title.default` = titre par défaut
  - `title.template = '%s | Portfolio de Zo Rojo'` pour que chaque
    page puisse définir juste son titre court
  - description globale en fallback
- Pages statiques (`page.js`, `projets/page.js`, `formation/page.js`,
  `a-propos/page.js`, `contact/page.js`) :
  - `export const metadata = { title, description }`
  - la home utilise `title.absolute` pour ne pas subir le template
- Pages dynamiques (`projets/[slug]`, `formation/[slug]`) :
  - `generateMetadata({ params })` qui renvoie le titre du projet
    ou de la formation, et le `shortDescription` comme meta
    description
  - ajout de balises `openGraph` (title, description, image) pour
    un partage correct sur les réseaux sociaux
  - fallback si le slug n'existe pas (title « non trouvé »)
EOF
```

### Commit 2 — Section « Projets featured » sur l'accueil (optionnel)

```bash
git add app/page.js app/page.module.css
git commit -F- <<'EOF'
feat(home): ajoute une section « Projets mis en avant »

Utilise le champ `featured` de `data/projects.json` pour afficher
les projets marqués comme tel sur la page d'accueil.

- `app/page.js` :
  - filtre `projectsData.filter(p => p.featured)`
  - nouvelle `<section>` avec grille de cartes cliquables
  - chaque carte affiche image, titre, shortDescription, tags
- `app/page.module.css` :
  - styles `.sectionTitle`, `.featuredGrid`, `.featuredCard`,
    `.featuredImageWrapper`, `.featuredImage`, `.featuredTags`
  - responsive via `auto-fit, minmax(300px, 1fr)`
EOF
```

---

## ✅ Récapitulatif — ce qui était fait vs ce qui manquait

| Élément | Statut |
|---|---|
| `data/formations.json` créé | ✅ déjà fait |
| `app/formation/page.js` → JSON | ✅ déjà fait |
| `app/formation/[slug]/page.js` → JSON | ✅ déjà fait |
| Bug `notFound()` corrigé | ✅ déjà fait |
| CSS image formations | ✅ déjà fait |
| `generateStaticParams()` formations | ✅ déjà fait |
| **Metadata par page (title + description)** | 🆕 à ajouter |
| **`generateMetadata()` sur les `[slug]`** | 🆕 à ajouter |
| **`title.template` dans le layout** | 🆕 à ajouter |
| **`openGraph` sur les pages dynamiques** | 🆕 (bonus) |
| Section « Projets featured » sur l'accueil | 🆕 (bonus, « À vous de jouer ») |

---

## 🎯 Résultat final

Après ces ajouts :

1. **Chaque page** a un titre unique et une description pertinente → **SEO optimal**
2. **Les pages de détail** affichent le titre du projet/formation + le `shortDescription` du JSON
3. **Le partage sur les réseaux sociaux** (Facebook, WhatsApp, LinkedIn) affiche un titre et une image corrects grâce à `openGraph`
4. **Le build statique** contient bien les balises `<title>` et `<meta>` dans le HTML pré-rendu (crawlables par Google)

Tout est prêt pour passer au chapitre suivant. 🚀

---

---

# L'erreur n'a rien à voir avec les améliorations futures

L'erreur est **beaucoup plus simple** : dans `app/page.js`, tu utilises `projectsData` mais **tu n'as pas ajouté l'import**. C'est juste un oubli lors du copier-coller du code bonus.

```js
// ❌ Il manque cette ligne
import projectsData from '@/data/projects.json'
```

Mais comme tu veux quand même faire les améliorations (Card réutilisable + `lib/data.js`), autant **tout faire d'un coup** et bien structurer. Ça va d'ailleurs rendre l'import beaucoup plus propre.

---

## 🎯 Plan des 3 étapes

1. **Créer `lib/data.js`** — centralise tous les accès aux données (projets + formations)
2. **Créer `ProjectCard` + `FormationCard`** — évite la duplication de code entre les pages liste
3. **Refactorer** `app/page.js`, `app/projets/page.js`, `app/formation/page.js` (et les `[slug]` en bonus) pour utiliser ces 3 nouveaux outils

---

## 📄 Étape 1 — `lib/data.js`

📄 **`lib/data.js`** *(nouveau fichier, à la racine du projet)*

```js
import projectsData from '@/data/projects.json'
import formationsData from '@/data/formations.json'

// ═══════════════ PROJETS ═══════════════

export function getProjects() {
  return projectsData
}

export function getProjectBySlug(slug) {
  return projectsData.find((p) => p.slug === slug)
}

export function getFeaturedProjects() {
  return projectsData.filter((p) => p.featured)
}

// ═══════════════ FORMATIONS ═══════════════

export function getFormations() {
  return formationsData
}

export function getFormationBySlug(slug) {
  return formationsData.find((f) => f.slug === slug)
}

export function getFeaturedFormations() {
  return formationsData.filter((f) => f.featured)
}
```

### Avantages

| Avant | Après |
|---|---|
| Chaque page importe le JSON et refait `find()` / `filter()` | Une fonction nommée, lisible |
| Changer la source (JSON → API, DB) demande de modifier 4 fichiers | Un seul fichier `lib/data.js` à modifier |
| Logique de filtrage dupliquée | Centralisée et testable |

> ⚠️ **Important — Server uniquement** : ces fonctions sont **synchrones** et importent des JSON. Elles sont destinées à être appelées depuis des **Server Components** (ce qui est le cas partout dans ton projet). Si un jour tu veux les appeler depuis un Client Component, il faudra passer par une API ou une Server Action.

---

## 📄 Étape 2 — Créer `ProjectCard`

📄 **`components/ProjectCard/ProjectCard.jsx`** *(nouveau)*

```jsx
import Link from 'next/link'
import styles from './ProjectCard.module.css'
import Tag from '@/components/Tag/Tag'

export default function ProjectCard({ project }) {
  return (
    <Link href={`/projets/${project.slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        <img
          src={project.image}
          alt={project.title}
          className={styles.image}
        />
      </div>
      <div className={styles.content}>
        <h2>{project.title}</h2>
        <p>{project.shortDescription}</p>
        <div className={styles.tags}>
          {project.tags.map((tech) => (
            <Tag key={tech}>{tech}</Tag>
          ))}
        </div>
        <span className={styles.viewMore}>Voir le projet →</span>
      </div>
    </Link>
  )
}
```

📄 **`components/ProjectCard/ProjectCard.module.css`** *(nouveau)*

```css
.card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  text-decoration: none;
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
}

.card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.15);
}

.imageWrapper {
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #f0f0f0;
}

.image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.content {
  padding: 2rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.card h2 {
  font-size: 1.5rem;
  margin-bottom: 0.75rem;
  color: #364AB0;
}

.card p {
  color: #666;
  margin-bottom: 1.5rem;
  line-height: 1.6;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.viewMore {
  display: inline-block;
  margin-top: auto;
  padding-top: 1rem;
  color: #364AB0;
  font-weight: 600;
}
```

### 🎯 Server ou Client ?

**Server Component** ✅ — aucune interactivité :
- `<Link>` fonctionne en Server
- `map()` = JS standard
- Pas de `useState`, pas d'`onClick`, pas de `useEffect`
- Pas de `'use client'` en haut

C'est exactement l'application de la **règle 1** : inutile de marquer client ce qui ne l'est pas.

---

## 📄 Étape 3 — Créer `FormationCard`

📄 **`components/FormationCard/FormationCard.jsx`** *(nouveau)*

```jsx
import Link from 'next/link'
import styles from './FormationCard.module.css'

export default function FormationCard({ formation }) {
  return (
    <Link href={`/formation/${formation.slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        <img
          src={formation.image}
          alt={formation.title}
          className={styles.image}
        />
      </div>
      <div className={styles.content}>
        <h2>{formation.title}</h2>
        <p>{formation.shortDescription}</p>
        <div className={styles.tags}>
          {formation.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <span className={styles.viewMore}>Voir la formation →</span>
      </div>
    </Link>
  )
}
```

📄 **`components/FormationCard/FormationCard.module.css`** *(nouveau — mêmes styles que ProjectCard)*

```css
.card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  text-decoration: none;
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
}

.card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.15);
}

.imageWrapper {
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #f0f0f0;
}

.image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.content {
  padding: 2rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.card h2 {
  font-size: 1.5rem;
  margin-bottom: 0.75rem;
  color: #364AB0;
}

.card p {
  color: #666;
  margin-bottom: 1.5rem;
  line-height: 1.6;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tags span {
  background: #f0f0f0;
  padding: 0.375rem 0.75rem;
  border-radius: 20px;
  font-size: 0.875rem;
  color: #555;
}

.viewMore {
  display: inline-block;
  margin-top: auto;
  padding-top: 1rem;
  color: #364AB0;
  font-weight: 600;
}
```

> 💡 Deux différences mineures entre les deux cartes : FormationCard utilise `<span>{tag}</span>` (tags inline) au lieu de `<Tag>` (composant), parce que les tags de formation sont « Bac +2 », « 9 mois » — plus proches de badges que de technologies. Si tu veux uniformiser, remplace par `<Tag>` dans FormationCard et supprime `.tags span` du CSS.

---

## 📄 Étape 4 — Refactorer `app/page.js` (corrige l'erreur + utilise `lib/data`)

📄 **`app/page.js`** *(version complète)*

```jsx
import Link from 'next/link'
import styles from "./page.module.css"
import Tag from "../components/Tag/Tag"
import ProjectCard from '@/components/ProjectCard/ProjectCard'
import { getFeaturedProjects } from '@/lib/data'

const technologies = [
  "React",
  "Next.js",
  "Node.js",
  "TypeScript",
  "Tailwind CSS",
]

export const metadata = {
  title: {
    absolute: 'Portfolio de Zo Rojo | Développeur Web Full-Stack',
  },
  description:
    'Découvrez le portfolio de Zo Rojo, développeur web spécialisé en React, Next.js et Node.js.',
}

export default function Home() {
  const featuredProjects = getFeaturedProjects()

  return (
    <>
      <div className={styles.hero}>
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>
            Bonjour, je suis <span className={styles.highlight}>Rojo Zo</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Développeur Web Full-Stack
          </p>
          <p className={styles.heroDescription}>
            Je crée des applications web modernes, performantes et accessibles
            avec React, Next.js et Node.js.
          </p>
          <div className={styles.heroButtons}>
            <Link href="/projets" className={`${styles.btn} ${styles.btnPrimary}`}>
              Voir mes projets
            </Link>
            <Link href="/contact" className={`${styles.btn} ${styles.btnSecondary}`}>
              Me contacter
            </Link>
          </div>

          <div className={styles.tagsContainer}>
            {technologies.map((tech) => (
              <Tag key={tech}>{tech}</Tag>
            ))}
          </div>
        </div>
      </div>

      <section className={`container ${styles.featuredSection}`}>
        <h2 className={styles.sectionTitle}>Projets mis en avant</h2>
        <div className={styles.featuredGrid}>
          {featuredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>
    </>
  )
}
```

### ⚠️ Vérifie les styles dans `app/page.module.css`

Le code ci-dessus utilise `.featuredSection`, `.sectionTitle`, `.featuredGrid`. Assure-toi qu'ils existent :

```css
.featuredSection {
  padding-top: 4rem;
  padding-bottom: 4rem;
}

.sectionTitle {
  font-size: 2rem;
  font-weight: 700;
  color: #364AB0;
  margin-bottom: 2rem;
  text-align: center;
}

.featuredGrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
}
```

*(Si tu avais déjà ajouté les styles pour `featuredCard`, `featuredImageWrapper`, etc., tu peux les supprimer : le `ProjectCard` a maintenant ses propres styles.)*

---

## 📄 Étape 5 — Refactorer `app/projets/page.js`

📄 **`app/projets/page.js`** *(beaucoup plus simple)*

```jsx
import styles from './page.module.css'
import ProjectCard from '@/components/ProjectCard/ProjectCard'
import { getProjects } from '@/lib/data'

export const metadata = {
  title: 'Mes Projets',
  description:
    'Découvrez les projets sur lesquels j\'ai travaillé : applications web, API, outils.',
}

export default function Projects() {
  const projects = getProjects()

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Mes Projets</h1>
      <p className={styles.description}>
        Découvrez les projets sur lesquels j&apos;ai travaillé
      </p>

      <div className={styles.grid}>
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </div>
  )
}
```

### 🎁 Nettoyage de `app/projets/page.module.css`

Tu peux maintenant **supprimer** tous les styles de carte (ils sont dans `ProjectCard.module.css`) :

```css
/* ✅ À GARDER */
.container { ... }
.title { ... }
.description { ... }
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
}

/* ❌ À SUPPRIMER (déplacés dans ProjectCard.module.css) */
.card { ... }
.card:hover { ... }
.card h2 { ... }
.card p { ... }
.imageWrapper { ... }
.image { ... }
.content { ... }
.tags { ... }
.tags span { ... }
.viewMore { ... }
```

**Le CSS module de la page ne contient plus que le layout de la grille et des titres** — c'est le principe même de la séparation des responsabilités.

---

## 📄 Étape 6 — Refactorer `app/formation/page.js`

📄 **`app/formation/page.js`** *(même schéma)*

```jsx
import styles from './page.module.css'
import FormationCard from '@/components/FormationCard/FormationCard'
import { getFormations } from '@/lib/data'

export const metadata = {
  title: 'Mes Formations',
  description:
    'Découvrez les parcours diplômants d\'OpenClassrooms que j\'ai suivis.',
}

export default function Formations() {
  const formations = getFormations()

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Mes Formations</h1>
      <p className={styles.description}>
        Découvrez les parcours diplômants d&apos;OpenClassrooms
      </p>

      <div className={styles.grid}>
        {formations.map((formation) => (
          <FormationCard key={formation.id} formation={formation} />
        ))}
      </div>
    </div>
  )
}
```

### 🎁 Nettoyage de `app/formation/page.module.css`

Idem : garde `.container`, `.title`, `.description`, `.grid`. Supprime tout le reste.

---

## 📄 Étape 7 — Simplifier les pages `[slug]` avec `lib/data.js`

### `app/projets/[slug]/page.js`

```jsx
import { notFound } from 'next/navigation'
import styles from './page.module.css'
import { getProjectBySlug, getProjects } from '@/lib/data'

export function generateStaticParams() {
  return getProjects().map((project) => ({
    slug: project.slug,
  }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const project = getProjectBySlug(slug)

  if (!project) {
    return {
      title: 'Projet non trouvé',
      description: 'Ce projet n\'existe pas ou a été supprimé.',
    }
  }

  return {
    title: project.title,
    description: project.shortDescription,
    openGraph: {
      title: project.title,
      description: project.shortDescription,
      images: [project.image],
    },
  }
}

export default async function ProjectDetail({ params }) {
  const { slug } = await params
  const project = getProjectBySlug(slug)

  if (!project) notFound()

  return (
    // ... code de la page inchangé
  )
}
```

### `app/formation/[slug]/page.js`

```jsx
import { notFound } from 'next/navigation'
import styles from './page.module.css'
import { getFormationBySlug, getFormations } from '@/lib/data'

export function generateStaticParams() {
  return getFormations().map((formation) => ({
    slug: formation.slug,
  }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const formation = getFormationBySlug(slug)

  if (!formation) {
    return {
      title: 'Formation non trouvée',
      description: 'Cette formation n\'existe pas ou a été supprimée.',
    }
  }

  return {
    title: formation.title,
    description: formation.shortDescription,
    openGraph: {
      title: formation.title,
      description: formation.shortDescription,
      images: [formation.image],
    },
  }
}

export default async function FormationDetail({ params }) {
  const { slug } = await params
  const formation = getFormationBySlug(slug)

  if (!formation) notFound()

  return (
    // ... code de la page inchangé
  )
}
```

---

## 📁 Arborescence finale

```
mon-portfolio/
├── data/
│   ├── projects.json
│   └── formations.json
├── lib/
│   └── data.js                          ← 🆕
├── components/
│   ├── Tag/
│   ├── Navigation/
│   ├── ContactForm/
│   ├── ProjectCard/                     ← 🆕
│   │   ├── ProjectCard.jsx
│   │   └── ProjectCard.module.css
│   └── FormationCard/                   ← 🆕
│       ├── FormationCard.jsx
│       └── FormationCard.module.css
└── app/
    ├── page.js                          ✏️  corrigé + simplifié
    ├── projets/
    │   ├── page.js                      ✏️  simplifié
    │   ├── page.module.css              ✏️  nettoyé
    │   └── [slug]/page.js               ✏️  utilise lib/data
    ├── formation/
    │   ├── page.js                      ✏️  simplifié
    │   ├── page.module.css              ✏️  nettoyé
    │   └── [slug]/page.js               ✏️  utilise lib/data
    └── ...
```

---

## 🧪 Test

```bash
npm run dev
```

| URL | Vérifier |
|---|---|
| `/` | ✅ **L'erreur a disparu** — section « Projets mis en avant » affiche les 2 projets `featured: true` |
| `/projets` | ✅ 4 cartes s'affichent via `<ProjectCard>` |
| `/projets/taskflow-app` | ✅ Page de détail OK |
| `/formation` | ✅ 3 cartes via `<FormationCard>` |
| `/formation/integrateur-web` | ✅ Page de détail OK |

```bash
npm run build
```

Doit passer sans erreur, avec `● (SSG)` sur les 2 routes dynamiques.

---

## 📝 Commits — 2 commits atomiques

### Commit 1 — `lib/data.js`

```bash
git add lib/data.js
git commit -F- <<'EOF'
refactor(data): centralise les accès aux données dans lib/data.js

Crée un point d'entrée unique pour lire les projets et les formations.
Les pages n'importent plus directement les JSON ni ne refont
find() / filter() à chaque fois.

Fonctions exportées :
- getProjects() / getProjectBySlug(slug) / getFeaturedProjects()
- getFormations() / getFormationBySlug(slug) / getFeaturedFormations()

Toutes sont synchrones et destinées aux Server Components uniquement.
EOF
```

### Commit 2 — Composants Card + refactor + fix de l'erreur

```bash
git add components/ProjectCard/ components/FormationCard/ \
        app/page.js app/page.module.css \
        app/projets/page.js app/projets/page.module.css \
        app/formation/page.js app/formation/page.module.css \
        app/projets/[slug]/page.js app/formation/[slug]/page.js
git commit -F- <<'EOF'
refactor(ui): extrait ProjectCard/FormationCard et simplifie les pages

Corrige aussi l'erreur `projectsData is not defined` dans
app/page.js (import manquant) en remplaçant l'accès direct par
`getFeaturedProjects()` de lib/data.

- `components/ProjectCard/` et `components/FormationCard/` :
  - composants Server (pas de 'use client')
  - affichent image, titre, shortDescription, tags, lien
  - styles déplacés depuis les CSS modules des pages
- `app/page.js` :
  - utilise `getFeaturedProjects()`
  - affiche les projets via `<ProjectCard>`
  - nouvelle section « Projets mis en avant »
- `app/projets/page.js` et `app/formation/page.js` :
  - utilisent `getProjects()` / `getFormations()`
  - rendent via `<ProjectCard>` / `<FormationCard>`
  - CSS modules nettoyés (ne gardent que container/title/description/grid)
- `app/projets/[slug]/page.js` et `app/formation/[slug]/page.js` :
  - utilisent `getProjectBySlug` / `getFormationBySlug`
  - `generateStaticParams` et `generateMetadata` s'appuient sur
    `getProjects()` / `getFormations()`
EOF
```

---

## 🎯 Réponse à ta question

> *« Est-ce qu'il y a lien avec les améliorations futures ? »*

**Non**, l'erreur `projectsData is not defined` était **uniquement un import manquant** dans `app/page.js`. Ça n'avait aucun rapport avec les composants Card ou `lib/data.js`.

**Mais** en faisant ces refactorings **maintenant**, tu obtiens exactement ce qui aurait évité l'erreur :
- `getFeaturedProjects()` remplace l'accès direct au JSON
- Impossible d'oublier un import puisque la fonction encapsule l'accès

C'est un des bénéfices classiques de la centralisation : **les erreurs d'import disparaissent** parce que les pages n'ont plus affaire qu'à des fonctions nommées. 🎯

---

---

# Chapitre performance — on attaque 🚀

Plan complet en 8 étapes, chacune testable. À la fin : images optimisées, polices auto-hébergées, preload sur les pages de détail, et une image locale pour au moins une formation.

---

## 🎯 Étape 1 — `next.config.mjs` : autoriser les domaines d'images

Sans cette étape, `<Image>` **plante** dès qu'il voit une URL externe (`placehold.co`, etc.).

📄 **`next.config.mjs`** *(remplace tout)*

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
      {
        protocol: 'https',
        hostname: 'oc-static.imgix.net',
      },
    ],
  },
}

export default nextConfig
```

> ⚠️ Next.js refuse par défaut **toutes** les images externes. C'est une protection contre les fuites de données (tracking pixels, SSRF). Chaque domaine doit être déclaré explicitement.

---

## 🎯 Étape 2 — `app/layout.js` : Inter + Poppins

Ton layout utilise actuellement `Geist` et `Geist_Mono`. On passe à **Inter** (texte) + **Poppins** (titres), comme demandé.

📄 **`app/layout.js`** *(remplace tout)*

```js
import { Inter, Poppins } from 'next/font/google'
import './globals.css'
import Navigation from '@/components/Navigation/Navigation'
import Footer from '@/components/Footer/Footer'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

const poppins = Poppins({
  weight: ['400', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-poppins',
})

export const metadata = {
  title: {
    default: 'Portfolio de Zo Rojo',
    template: '%s | Portfolio de Zo Rojo',
  },
  description: 'Développeur web passionné par React et Next.js',
}

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${inter.variable} ${poppins.variable}`}>
      <body className={inter.className}>
        <Navigation />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  )
}
```

### Pourquoi ça marche

- **`subsets: ['latin']`** → télécharge uniquement les caractères utilisés (~20 Ko au lieu de 100 Ko+)
- **`display: 'swap'`** → affiche une police système en attendant, évite le **FOIT** (Flash Of Invisible Text)
- **`variable: '--font-inter'`** → expose la police comme variable CSS, utilisable dans `globals.css`
- **`className={inter.className}`** sur `<body>` → applique Inter à tout le contenu par défaut
- **`className={...}` sur `<html>`** → rend les variables CSS disponibles **partout** dans le DOM
- **Zéro requête vers Google Fonts** au runtime → les fichiers `.woff2` sont servis depuis `/_next/static/media/`, hébergés par ton serveur

---

## 🎯 Étape 3 — `app/globals.css` : appliquer les polices

📄 **`app/globals.css`** — ajoute (ou remplace le bloc `body`) :

```css
body {
  font-family: var(--font-inter), system-ui, -apple-system, sans-serif;
  font-weight: 400;
  line-height: 1.6;
  color: #333;
  background-color: #fafafa;
}

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-poppins), sans-serif;
  font-weight: 700;
  line-height: 1.2;
}
```

Le reste du fichier (reset `*`, `.container`, `.title`, `.description`) ne change pas.

---

## 🎯 Étape 4 — `components/ProjectCard/ProjectCard.jsx` : `<img>` → `<Image>`

📄 **`components/ProjectCard/ProjectCard.jsx`** *(remplace tout)*

```jsx
import Link from 'next/link'
import Image from 'next/image'
import styles from './ProjectCard.module.css'
import Tag from '@/components/Tag/Tag'

export default function ProjectCard({ project }) {
  return (
    <Link href={`/projets/${project.slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        <Image
          src={project.image}
          alt={project.title}
          width={800}
          height={500}
          className={styles.image}
        />
      </div>
      <div className={styles.content}>
        <h2>{project.title}</h2>
        <p>{project.shortDescription}</p>
        <div className={styles.tags}>
          {project.tags.map((tech) => (
            <Tag key={tech}>{tech}</Tag>
          ))}
        </div>
        <span className={styles.viewMore}>Voir le projet →</span>
      </div>
    </Link>
  )
}
```

### ⚠️ Le CSS ne change pas

Le `.image { width: 100%; height: 100%; object-fit: cover }` du CSS module **continue de s'appliquer** à la balise `<img>` interne que Next.js génère. Le `aspect-ratio: 16/10` du wrapper + `width: 800, height: 500` (ratio identique) → **zéro CLS**.

---

## 🎯 Étape 5 — `components/FormationCard/FormationCard.jsx` : même traitement

📄 **`components/FormationCard/FormationCard.jsx`** *(remplace tout)*

```jsx
import Link from 'next/link'
import Image from 'next/image'
import styles from './FormationCard.module.css'

export default function FormationCard({ formation }) {
  return (
    <Link href={`/formation/${formation.slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        <Image
          src={formation.image}
          alt={formation.title}
          width={800}
          height={500}
          className={styles.image}
        />
      </div>
      <div className={styles.content}>
        <h2>{formation.title}</h2>
        <p>{formation.shortDescription}</p>
        <div className={styles.tags}>
          {formation.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <span className={styles.viewMore}>Voir la formation →</span>
      </div>
    </Link>
  )
}
```

---

## 🎯 Étape 6 — `app/projets/[slug]/page.js` : `<Image>` + `preload`

📄 **`app/projets/[slug]/page.js`** *(remplace tout)*

```jsx
import Image from 'next/image'
import { notFound } from 'next/navigation'
import styles from './page.module.css'
import { getProjectBySlug, getProjects } from '@/lib/data'

export function generateStaticParams() {
  return getProjects().map((project) => ({
    slug: project.slug,
  }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const project = getProjectBySlug(slug)

  if (!project) {
    return {
      title: 'Projet non trouvé',
      description: "Ce projet n'existe pas ou a été supprimé.",
    }
  }

  return {
    title: project.title,
    description: project.shortDescription,
    openGraph: {
      title: project.title,
      description: project.shortDescription,
      images: [project.image],
    },
  }
}

export default async function ProjectDetail({ params }) {
  const { slug } = await params
  const project = getProjectBySlug(slug)

  if (!project) notFound()

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{project.title}</h1>
        <p className={styles.description}>{project.longDescription}</p>
      </div>

      <div className={styles.content}>
        <div className={styles.imageWrapper}>
          <Image
            src={project.image}
            alt={project.title}
            width={800}
            height={500}
            className={styles.image}
            preload
          />
        </div>

        <div className={styles.details}>
          <h2>Technologies utilisées</h2>
          <div className={styles.technologies}>
            {project.tags.map((tech) => (
              <span key={tech} className={styles.tech}>
                {tech}
              </span>
            ))}
          </div>

          <div className={styles.links}>
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
            >
              Voir le code →
            </a>
            <a
              href={project.demo}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.link} ${styles.linkPrimary}`}
            >
              Voir la démo →
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
```

### `preload` (Next 16) vs `priority` (Next 15 et avant)

| Version | Prop | Effet |
|---|---|---|
| **Next.js 16+** | `preload` | Ajoute `<link rel="preload">` et désactive le lazy load |
| **Next.js ≤ 15** | `priority` | Idem |

Si tu es en **Next 15**, remplace `preload` par `priority` :

```jsx
<Image
  src={project.image}
  alt={project.title}
  width={800}
  height={500}
  className={styles.image}
  priority
/>
```

> 💡 Utilise `preload`/`priority` **uniquement** pour l'image **au-dessus de la ligne de flottaison** (hero, première image visible). Sur les cartes de la grille (étape 4 et 5), on ne le met pas → les images sont chargées en lazy par défaut.

---

## 🎯 Étape 7 — `app/formation/[slug]/page.js` : même traitement

📄 **`app/formation/[slug]/page.js`** *(remplace tout)*

```jsx
import Image from 'next/image'
import { notFound } from 'next/navigation'
import styles from './page.module.css'
import { getFormationBySlug, getFormations } from '@/lib/data'

export function generateStaticParams() {
  return getFormations().map((formation) => ({
    slug: formation.slug,
  }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const formation = getFormationBySlug(slug)

  if (!formation) {
    return {
      title: 'Formation non trouvée',
      description: "Cette formation n'existe pas ou a été supprimée.",
    }
  }

  return {
    title: formation.title,
    description: formation.shortDescription,
    openGraph: {
      title: formation.title,
      description: formation.shortDescription,
      images: [formation.image],
    },
  }
}

export default async function FormationDetail({ params }) {
  const { slug } = await params
  const formation = getFormationBySlug(slug)

  if (!formation) notFound()

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{formation.title}</h1>
        <p className={styles.description}>{formation.longDescription}</p>
      </div>

      <div className={styles.content}>
        <div className={styles.imageWrapper}>
          <Image
            src={formation.image}
            alt={formation.title}
            width={800}
            height={500}
            className={styles.image}
            preload
          />
        </div>

        <div className={styles.details}>
          <h2>Détails</h2>
          <div className={styles.technologies}>
            {formation.tags.map((tag) => (
              <span key={tag} className={styles.tech}>
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
```

---

## 🎯 Étape 8 — Image locale pour une formation + metadata formation

### 8.1 — Créer le dossier et une image SVG

📁 **`public/images/formations/`** *(nouveau dossier)*

Crée le fichier **`public/images/formations/integrateur-web.svg`** :

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#667eea"/>
      <stop offset="100%" stop-color="#764ba2"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#bg)"/>
  <g fill="#ffffff" font-family="sans-serif" text-anchor="middle">
    <text x="400" y="220" font-size="64" font-weight="700">Intégrateur Web</text>
    <text x="400" y="280" font-size="24" opacity="0.85">Bac +2 · 9 mois</text>
    <text x="400" y="360" font-size="18" opacity="0.7">HTML · CSS · Accessibilité</text>
  </g>
</svg>
```

### 8.2 — Utiliser cette image dans `data/formations.json`

📄 **`data/formations.json`** — modifie l'entrée `integrateur-web` :

```json
{
  "id": 1,
  "slug": "integrateur-web",
  "title": "Intégrateur Web",
  "shortDescription": "Formation en Intégration Web",
  "longDescription": "Formation en Intégration Web. Apprenez à créer des sites web responsive et accessibles, en maîtrisant HTML, CSS et les bonnes pratiques d'accessibilité.",
  "image": "/images/formations/integrateur-web.svg",
  "tags": ["Bac +2", "9 mois"],
  "featured": true
}
```

Les deux autres (`testeur-logiciel`, `developpeur-low-code`) gardent `https://placehold.co/800x500/png`.

> 💡 Pour une image **locale**, **aucun remotePattern n'est requis** — c'est déjà sous ton contrôle. Next.js optimise automatiquement les SVG (pas de conversion) et les JPG/PNG/WebP (conversion en AVIF/WebP + redimensionnement).

### 8.3 — Metadata formation (si pas déjà fait)

Vérifie que **`app/formation/page.js`** a bien :

```js
export const metadata = {
  title: 'Mes Formations',
  description: 'Découvrez les parcours diplômants d\'OpenClassrooms que j\'ai suivis.',
}
```

Si ce n'est pas déjà en place, ajoute-le.

---

## 🧪 Test complet

```bash
npm run dev
```

### 1. Vérifier l'optimisation des images

Ouvre Chrome DevTools → onglet **Network** → filtre **Img** :

| Avant | Après |
|---|---|
| `/projets/taskflow-app` → 1 requête vers `placehold.co` en `image/png` (taille originale) | 1 requête vers `/_next/image?url=...` en `image/webp` (ou `avif` si supporté) |
| Plusieurs images dans la grille | Images des cartes hors-écran chargées en **lazy** (visible quand tu scrolles) |
| `<img src="/images/...">` | `<img src="/_next/image?url=%2Fimages%2F..." loading="lazy" decoding="async">` |

### 2. Vérifier les polices

Onglet **Network** → filtre **Font** :

- ❌ Avant : requêtes vers `fonts.googleapis.com` et `fonts.gstatic.com`
- ✅ Après : fichiers `.woff2` servis depuis `/_next/static/media/...`

Onglet **Elements** : cherche `<html class="...__variable_xxx ...__variable_yyy">` → les variables CSS `--font-inter` et `--font-poppins` doivent apparaître dans le `<style>` ou dans `getComputedStyle`.

### 3. Vérifier `preload`

Sur `/projets/taskflow-app`, onglet **Elements** → `<head>` :

```html
<link rel="preload" as="image" href="/_next/image?url=...&w=1920&q=75"/>
```

La balise `<link rel="preload">` pour l'image principale est présente. ✅

### 4. Vérifier le SVG local

`/formation/integrateur-web` → l'image SVG s'affiche avec le dégradé violet et le texte « Intégrateur Web ».

### 5. Lighthouse

```bash
npm run build
npm start
```

Puis Chrome DevTools → **Lighthouse** → **Analyze page load** :

| Métrique | Cible |
|---|---|
| Performance | **90+** |
| LCP | **< 2.5 s** |
| CLS | **< 0.1** |
| First Contentful Paint | **< 1.8 s** |

---

## 📝 Commits — 3 commits atomiques

### Commit 1 — Configuration (images externes + polices)

```bash
git add next.config.mjs app/layout.js app/globals.css
git commit -F- <<'EOF'
perf: active l'optimisation d'images et next/font

- `next.config.mjs` : ajoute `remotePatterns` pour placehold.co et
  oc-static.imgix.net (sinon <Image> rejette les URLs externes)
- `app/layout.js` :
  - remplace Geist par Inter (texte) + Poppins (titres)
  - `display: 'swap'` pour éviter le FOIT
  - variables CSS `--font-inter` / `--font-poppins` exposées sur <html>
  - `inter.className` appliqué sur <body>
- `app/globals.css` :
  - `body { font-family: var(--font-inter) }`
  - `h1..h6 { font-family: var(--font-poppins) }`
EOF
```

### Commit 2 — Composant `<Image>` partout

```bash
git add components/ProjectCard/ProjectCard.jsx \
        components/FormationCard/FormationCard.jsx \
        app/projets/[slug]/page.js \
        app/formation/[slug]/page.js
git commit -F- <<'EOF'
perf(images): remplace <img> par next/image dans les cartes et détails

- `ProjectCard` et `FormationCard` : <Image width=800 height=500>
  - lazy load automatique (aucune prop preload sur les cartes)
  - dimensions fixes → zéro CLS
  - conversion auto en WebP/AVIF
- `app/projets/[slug]/page.js` et `app/formation/[slug]/page.js` :
  - <Image preload> pour l'image principale (LCP optimisé)
  - en Next 15 : remplacer `preload` par `priority`
- Le CSS (width/height 100%, object-fit: cover) reste inchangé
EOF
```

### Commit 3 — Image locale + metadata formations

```bash
git add public/images/formations/integrateur-web.svg \
        data/formations.json \
        app/formation/page.js \
        app/formation/[slug]/page.js
git commit -F- <<'EOF'
feat(formations): image locale SVG + metadata SEO

- Ajoute `public/images/formations/integrateur-web.svg` : image
  vectorielle dégradée (pas d'optimisation nécessaire pour SVG)
- `data/formations.json` : `integrateur-web.image` pointe vers le
  fichier local au lieu de placehold.co
- Vérifie que `app/formation/page.js` expose bien `metadata` (title
  + description) et que `app/formation/[slug]/page.js` utilise
  `generateMetadata` avec openGraph
EOF
```

---

## 📊 Récapitulatif des gains

| Optimisation | Avant | Après |
|---|---|---|
| **Images** | PNG 800×500 servi brut (~50-100 Ko) | WebP/AVIF auto (~20-40 Ko), + responsive si plusieurs tailles |
| **CLS** | Layout saute au chargement des images | 0 (dimensions fixes) |
| **Lazy load** | Toutes les images chargées d'un coup | Seules les visibles chargent, le reste à la demande |
| **LCP** (image détail) | Découverte tardive | `<link rel="preload">` → chargement prioritaire |
| **Polices** | Google Fonts (requête externe, FOIT) | Auto-hébergées (aucune requête tierce, `display: swap`) |
| **Taille des fonts** | Toutes les graisses (~200 Ko) | 3 graisses uniquement + subset latin (~30 Ko) |

---

## 🎁 Bonus — 4 améliorations optionnelles

Si tu veux pousser plus loin :

### 1. `sizes` sur les images responsives

Sur les cartes de la grille, ajoute `sizes` pour que Next.js choisisse la bonne résolution :

```jsx
<Image
  src={project.image}
  alt={project.title}
  width={800}
  height={500}
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px"
  className={styles.image}
/>
```

→ Évite de télécharger une image 800px pour un écran 375px.

### 2. `placeholder="blur"` sur les images

Pour un effet de flou pendant le chargement :

```jsx
<Image
  ...
  placeholder="blur"
  blurDataURL="data:image/svg+xml;base64,..."
/>
```

Nécessite un `blurDataURL` (base64 d'une mini-image). Utile sur les vraies photos haute résolution.

### 3. `qualities` dans `next.config.mjs`

Par défaut Next.js sert en qualité 75. Tu peux autoriser d'autres valeurs :

```js
images: {
  qualities: [50, 75, 90],
  remotePatterns: [...],
}
```

Puis `quality={90}` sur une image de hero.

### 4. Remplacer `placehold.co` par des SVG locaux

Les placeholders externes ajoutent une latence (DNS + TLS vers un domaine tiers). Un SVG local par projet, comme pour `integrateur-web`, supprimerait tous les appels externes. C'est l'idéal pour un portfolio en production.

---

## 🎯 Tu peux tester

```bash
npm run build && npm start
```

Ouvre `/projets`, `/projets/taskflow-app`, `/formation`, `/formation/integrateur-web`, puis lance **Lighthouse** sur chaque page. Tu devrais voir **90+ en Performance** et **100 en SEO** si les métadonnées sont bien en place. 🚀

Dis-moi les résultats (ou si une étape coince) et on ajuste.

---

---



---

---



---

---



---

---

...

---

---


