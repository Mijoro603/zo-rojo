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



---

---



---

---

...

---

---


