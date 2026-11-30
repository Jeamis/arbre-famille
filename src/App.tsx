import { useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { configure, supabase } from './lib/supabase'
import type { Donnees, Membre } from './types'
import { Arbre, construire, idsDe, racines } from './Tree'
import { Fiche, Formulaire, nomComplet } from './Panel'

export default function App() {
  const [membres, setMembres] = useState<Membre[]>([])
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [selId, setSelId] = useState<string | null>(null)
  const [rootId, setRootId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<Membre> | null>(null)
  const [login, setLogin] = useState(false)
  const [q, setQ] = useState('')
  const admin = !!session

  const charger = async () => {
    const { data, error } = await supabase.from('membres').select('*')
    if (error) setErreur(error.message)
    else {
      const l = (data as Membre[]).sort(
        (a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id, undefined, { numeric: true })
      )
      setMembres(l); setErreur('')
    }
    setChargement(false)
  }

  useEffect(() => {
    if (!configure) { setChargement(false); return }
    charger()
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const liste = useMemo(() => racines(membres), [membres])
  const racine = liste.find(r => r.id === rootId) ?? liste[0]
  const noeud = useMemo(() => (racine ? construire(racine, membres) : null), [racine, membres])
  const branche = useMemo(() => {
    const m = new Map<string, string>()
    liste.forEach(r => idsDe(construire(r, membres)).forEach(id => m.set(id, r.id)))
    return m
  }, [liste, membres])
  const sel = membres.find(m => m.id === selId) ?? null
  const trouves = q.trim()
    ? membres.filter(m => nomComplet(m).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : []

  const choisir = (id: string) => {
    setSelId(id); setForm(null); setQ('')
    const r = branche.get(id)
    if (r) setRootId(r)
  }

  const enregistrer = async (d: Donnees): Promise<string | void> => {
    const { id: eid, ...row } = d
    let id = eid
    if (eid) {
      const { error } = await supabase.from('membres').update(row).eq('id', eid)
      if (error) return error.message
    } else {
      const { data, error } = await supabase.from('membres').insert(row).select('id').single()
      if (error) return error.message
      id = data.id as string
    }
    const ancien = membres.find(m => m.id === eid)?.conjoint_id
    if (ancien && ancien !== row.conjoint_id)
      await supabase.from('membres').update({ conjoint_id: null }).eq('id', ancien).eq('conjoint_id', id!)
    if (row.conjoint_id) await supabase.from('membres').update({ conjoint_id: id }).eq('id', row.conjoint_id)
    await charger()
    setForm(null); setSelId(id!)
  }

  const supprimer = async (m: Membre) => {
    if (!confirm(`Supprimer ${nomComplet(m)} ? Les liens avec ses proches seront retirés.`)) return
    const { error } = await supabase.from('membres').delete().eq('id', m.id)
    if (error) return setErreur(error.message)
    setSelId(null); await charger()
  }

  const ajouterEnfant = (p: Membre) => {
    const c = membres.find(x => x.id === p.conjoint_id)
    setForm(p.sexe === 'F'
      ? { mere_id: p.id, pere_id: c?.id ?? null, nom: c?.nom ?? '' }
      : { pere_id: p.id, mere_id: c?.id ?? null, nom: p.nom })
  }

  const panneau = form || sel

  return (
    <div className="app">
      <header>
        <h1>Arbre de famille</h1>
        <div className="outils">
          <div className="recherche">
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Chercher une personne" />
            {trouves.length > 0 && (
              <ul>{trouves.map(m => <li key={m.id}><button onClick={() => choisir(m.id)}>{nomComplet(m)}</button></li>)}</ul>
            )}
          </div>
          {liste.length > 1 && (
            <select value={racine?.id} onChange={e => setRootId(e.target.value)} aria-label="Branche affichée">
              {liste.map(r => <option key={r.id} value={r.id}>Branche de {nomComplet(r)}</option>)}
            </select>
          )}
          {admin && <button className="primaire" onClick={() => { setSelId(null); setForm({}) }}>Ajouter une personne</button>}
          {admin
            ? <button onClick={() => supabase.auth.signOut()}>Déconnexion</button>
            : <button onClick={() => setLogin(true)}>Connexion</button>}
        </div>
      </header>

      {!configure && <p className="alerte">Supabase n’est pas configuré : ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.</p>}
      {erreur && <p className="alerte">{erreur}</p>}

      <main className={panneau ? 'avec-panneau' : ''}>
        <section className="zone">
          {chargement ? <p className="vide">Chargement…</p>
            : noeud ? <Arbre n={noeud} sel={selId} onSelect={choisir} />
            : <p className="vide">{admin
                ? 'L’arbre est vide. Cliquez sur « Ajouter une personne » pour commencer.'
                : 'L’arbre est vide. Connectez-vous pour ajouter la première personne.'}</p>}
        </section>
        {panneau && (
          <aside>
            {form
              ? <Formulaire key={form.id ?? JSON.stringify(form)} init={form} tous={membres} onSave={enregistrer} onCancel={() => setForm(null)} />
              : sel && <Fiche m={sel} tous={membres} admin={admin} onSelect={choisir} onClose={() => setSelId(null)}
                  onEdit={() => setForm(sel)} onAddChild={() => ajouterEnfant(sel)}
                  onAddSpouse={() => setForm({ conjoint_id: sel.id })} onDelete={() => supprimer(sel)} />}
          </aside>
        )}
      </main>

      {login && <Connexion onClose={() => setLogin(false)} />}
    </div>
  )
}

function Connexion({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [err, setErr] = useState('')
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithPassword({ email, password: mdp })
    if (error) setErr('Email ou mot de passe incorrect.')
    else onClose()
  }
  return (
    <div className="voile" onClick={onClose}>
      <form className="modale" onClick={e => e.stopPropagation()} onSubmit={envoyer}>
        <h2>Connexion administrateur</h2>
        <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus /></label>
        <label>Mot de passe<input type="password" value={mdp} onChange={e => setMdp(e.target.value)} required /></label>
        {err && <p className="alerte">{err}</p>}
        <div className="actions"><button className="primaire" type="submit">Se connecter</button><button type="button" onClick={onClose}>Annuler</button></div>
      </form>
    </div>
  )
}
