export interface Membre {
  id: string
  prenom: string
  nom: string
  sexe: 'M' | 'F' | 'Autre'
  date_naissance: string
  lieu_naissance: string
  photo_url: string | null
  pere_id: string | null
  mere_id: string | null
  conjoint_id: string | null
  created_at?: string
}
export type Donnees = Omit<Membre, 'id' | 'created_at'> & { id?: string }
