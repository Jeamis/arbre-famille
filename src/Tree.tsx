import type { Membre } from './types'

export type Noeud = { a: Membre; b?: Membre; kids: Noeud[] }

export function construire(r: Membre, tous: Membre[], vus = new Set<string>()): Noeud {
  const b = tous.find(m => m.id === r.conjoint_id)
  vus.add(r.id)
  if (b) vus.add(b.id)
  const kids = tous.filter(
    m => !vus.has(m.id) &&
      (m.pere_id === r.id || m.mere_id === r.id || (b && (m.pere_id === b.id || m.mere_id === b.id)))
  )
  kids.forEach(k => vus.add(k.id))
  return { a: r, b, kids: kids.map(k => construire(k, tous, vus)) }
}

export const idsDe = (n: Noeud): string[] => [n.a.id, ...(n.b ? [n.b.id] : []), ...n.kids.flatMap(idsDe)]

// Une racine = une personne (ou un couple) sans parents connus ; la plus grande branche en premier
export function racines(tous: Membre[]): Membre[] {
  const aParents = (m?: Membre) => !!m && !!(m.pere_id || m.mere_id)
  const res: Membre[] = []
  for (const m of tous) {
    if (aParents(m)) continue
    const c = tous.find(x => x.id === m.conjoint_id)
    if (aParents(c) || (c && res.includes(c))) continue
    res.push(m)
  }
  return res.sort((x, y) => idsDe(construire(y, tous)).length - idsDe(construire(x, tous)).length)
}

type Props = { n: Noeud; sel: string | null; onSelect: (id: string) => void }

function Personne({ m, sel, onSelect }: { m: Membre; sel: boolean; onSelect: (id: string) => void }) {
  return (
    <button className={`pers s${m.sexe}${sel ? ' sel' : ''}`} onClick={() => onSelect(m.id)}>
      <span className="av">{m.photo_url ? <img src={m.photo_url} alt="" /> : (m.prenom[0] || '?')}</span>
      <span className="nm"><b>{m.prenom}</b><i>{m.nom}</i></span>
    </button>
  )
}

function Branche({ n, sel, onSelect }: Props) {
  return (
    <li>
      <div className="couple">
        <Personne m={n.a} sel={sel === n.a.id} onSelect={onSelect} />
        {n.b && (<><span className="union" /><Personne m={n.b} sel={sel === n.b.id} onSelect={onSelect} /></>)}
      </div>
      {n.kids.length > 0 && (
        <ul>{n.kids.map(k => <Branche key={k.a.id} n={k} sel={sel} onSelect={onSelect} />)}</ul>
      )}
    </li>
  )
}

export function Arbre(p: Props) {
  return <div className="tree"><ul><Branche {...p} /></ul></div>
}
