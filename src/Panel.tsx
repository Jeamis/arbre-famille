import { useState } from 'react'
import type { Donnees, Membre } from './types'

export const nomComplet = (m: Membre) => `${m.prenom} ${m.nom}`.trim()

function compresser(file: File, max = 320): Promise<string> {
  return new Promise((ok, ko) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      ok(c.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => ko(new Error('Image illisible'))
    img.src = url
  })
}

type FicheProps = {
  m: Membre; tous: Membre[]; admin: boolean
  onSelect: (id: string) => void; onClose: () => void
  onEdit: () => void; onAddChild: () => void; onAddSpouse: () => void; onDelete: () => void
}

export function Fiche({ m, tous, admin, onSelect, onClose, onEdit, onAddChild, onAddSpouse, onDelete }: FicheProps) {
  const get = (id: string | null) => tous.find(x => x.id === id)
  const pere = get(m.pere_id), mere = get(m.mere_id), conj = get(m.conjoint_id)
  const enfants = tous.filter(x => x.pere_id === m.id || x.mere_id === m.id)
  const fratrie = tous.filter(
    x => x.id !== m.id && ((m.pere_id && x.pere_id === m.pere_id) || (m.mere_id && x.mere_id === m.mere_id))
  )
  const d = m.date_naissance ? new Date(m.date_naissance + 'T00:00') : null
  const date = d && !isNaN(d.getTime())
    ? d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
  const Ligne = ({ t, l }: { t: string; l: Membre[] }) =>
    l.length ? (
      <div className="ligne"><dt>{t}</dt>
        <dd>{l.map(x => <button key={x.id} className="lien-p" onClick={() => onSelect(x.id)}>{nomComplet(x)}</button>)}</dd>
      </div>
    ) : null

  return (
    <div className="fiche">
      <button className="fermer" onClick={onClose} aria-label="Fermer">×</button>
      <div className={`grand-av s${m.sexe}`}>{m.photo_url ? <img src={m.photo_url} alt="" /> : (m.prenom[0] || '?')}</div>
      <h2>{m.prenom} <span>{m.nom}</span></h2>
      <dl>
        {(date || m.lieu_naissance) && (
          <div className="ligne"><dt>Naissance</dt>
            <dd>{[date, m.lieu_naissance].filter(Boolean).join(', ')}</dd></div>
        )}
        <Ligne t="Père" l={pere ? [pere] : []} />
        <Ligne t="Mère" l={mere ? [mere] : []} />
        <Ligne t="Conjoint" l={conj ? [conj] : []} />
        <Ligne t="Enfants" l={enfants} />
        <Ligne t="Frères et sœurs" l={fratrie} />
      </dl>
      {admin && (
        <div className="actions">
          <button onClick={onEdit}>Modifier</button>
          <button onClick={onAddChild}>Ajouter un enfant</button>
          {!conj && <button onClick={onAddSpouse}>Ajouter un conjoint</button>}
          <button className="danger" onClick={onDelete}>Supprimer</button>
        </div>
      )}
    </div>
  )
}

type FormProps = {
  init: Partial<Membre>; tous: Membre[]
  onSave: (d: Donnees) => Promise<string | void>; onCancel: () => void
}

export function Formulaire({ init, tous, onSave, onCancel }: FormProps) {
  const [v, setV] = useState({
    prenom: init.prenom ?? '', nom: init.nom ?? '', sexe: init.sexe ?? 'M',
    date_naissance: init.date_naissance ?? '', lieu_naissance: init.lieu_naissance ?? '',
    pere_id: init.pere_id ?? '', mere_id: init.mere_id ?? '', conjoint_id: init.conjoint_id ?? ''
  })
  const [photo, setPhoto] = useState<string | null>(init.photo_url ?? null)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: e.target.value })
  const autres = tous.filter(x => x.id !== init.id)
  const Choix = ({ k, l }: { k: 'pere_id' | 'mere_id' | 'conjoint_id'; l: Membre[] }) => (
    <select value={v[k]} onChange={set(k)}>
      <option value="">Aucun</option>
      {l.map(x => <option key={x.id} value={x.id}>{nomComplet(x)}</option>)}
    </select>
  )

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!v.prenom.trim()) return setErreur('Le prénom est obligatoire.')
    setEnvoi(true); setErreur('')
    const err = await onSave({
      id: init.id, prenom: v.prenom.trim(), nom: v.nom.trim().toUpperCase(), sexe: v.sexe as Membre['sexe'],
      date_naissance: v.date_naissance, lieu_naissance: v.lieu_naissance.trim(), photo_url: photo,
      pere_id: v.pere_id || null, mere_id: v.mere_id || null, conjoint_id: v.conjoint_id || null
    })
    if (err) { setErreur(err); setEnvoi(false) }
  }

  return (
    <form className="fiche formulaire" onSubmit={envoyer}>
      <h2>{init.id ? 'Modifier la fiche' : 'Nouvelle personne'}</h2>
      <label>Prénom<input value={v.prenom} onChange={set('prenom')} required /></label>
      <label>Nom<input value={v.nom} onChange={set('nom')} /></label>
      <label>Sexe
        <select value={v.sexe} onChange={set('sexe')}>
          <option value="M">Homme</option><option value="F">Femme</option><option value="Autre">Autre</option>
        </select>
      </label>
      <label>Date de naissance<input type="date" value={v.date_naissance} onChange={set('date_naissance')} /></label>
      <label>Lieu de naissance<input value={v.lieu_naissance} onChange={set('lieu_naissance')} /></label>
      <label>Père<Choix k="pere_id" l={autres.filter(x => x.sexe !== 'F')} /></label>
      <label>Mère<Choix k="mere_id" l={autres.filter(x => x.sexe !== 'M')} /></label>
      <label>Conjoint<Choix k="conjoint_id" l={autres} /></label>
      <label>Photo
        <input type="file" accept="image/*" onChange={async e => {
          const f = e.target.files?.[0]
          if (f) { try { setPhoto(await compresser(f)) } catch { setErreur('Image illisible.') } }
        }} />
      </label>
      {photo && <button type="button" className="lien-p" onClick={() => setPhoto(null)}>Retirer la photo</button>}
      {erreur && <p className="alerte">{erreur}</p>}
      <div className="actions">
        <button type="submit" className="primaire" disabled={envoi}>{envoi ? 'Enregistrement…' : 'Enregistrer'}</button>
        <button type="button" onClick={onCancel}>Annuler</button>
      </div>
    </form>
  )
}
