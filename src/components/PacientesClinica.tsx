// @ts-nocheck
import {useEffect,useState} from 'react';
import {api} from '@/lib/conexao';
const especieEmPortugues = (item) => ({dog:'Cachorro',cat:'Gato',other:item.speciesOther || 'Outro',outro:item.speciesOther || 'Outro'}[item.species] || item.species || 'Não informada');
export default function PacientesClinica(){
 const [items,setItems]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{api('/clinic/patients').then(setItems).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
 return <section className="section"><div className="container stack">
  <h2>Pacientes da equipe</h2>
  <p className="small muted">Pets cujos tutores autorizaram o acesso de um veterinário desta clínica.</p>
  {loading?<p>Carregando…</p>:error?<p role="alert">{error}</p>:items.length===0?<div className="empty-note">Nenhum paciente autorizado.</div>:<div className="grid grid-2">{items.map((item,i)=><div key={item.petId+'-'+i} className="card"><div className="card-body stack-sm"><h3>{item.petName}</h3><p>Veterinário: {item.vetName}</p><p className="small muted">Espécie: {especieEmPortugues(item)}</p></div></div>)}</div>}
 </div></section>;
}
