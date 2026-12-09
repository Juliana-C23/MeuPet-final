import {useEffect,useState} from 'react';
import CardAtendimento from './CardAtendimento';
import {api} from '@/lib/conexao';
type AtendimentoClinica={id:string;petName:string;title:string;type:string;date:string;status:string;tutorEmail:string;vetName?:string|null};
type VeterinarioClinica={id:string;name:string;crmv:string};
export default function AtendimentosClinica(){
 const [items,setItems]=useState<AtendimentoClinica[]>([]);
 const [aba,setAba]=useState('solicitado');
 const rotulos:Record<string,string>={solicitado:'Solicitações',encaminhado:'Encaminhados',aguardando_autorizacao:'Aguardando autorização',autorizado:'Agendados',realizado:'Concluídos',recusado:'Recusados'};
 const visiveis=items.filter(x=>x.status===aba);
 const [vets,setVets]=useState<VeterinarioClinica[]>([]);
 const [selected,setSelected]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const load=async()=>{try{const [a,b]=await Promise.all([api('/clinic/appointments'),api('/clinic/team')]);setItems(a);setVets(b);setError('');}catch(e){setError(e instanceof Error?e.message:'Não foi possível carregar os atendimentos.');}};
 useEffect(()=>{void load();const timer=window.setInterval(()=>{if(!busy&&document.visibilityState==='visible')void load();},15000);return ()=>window.clearInterval(timer);},[busy]);
 const encaminhar=async(id:string)=>{setBusy(true);setError('');setNotice('');try{await api('/clinic/appointments/'+encodeURIComponent(id)+'/assign',{method:'POST',body:JSON.stringify({vetId:selected[id]})});setNotice('Atendimento encaminhado. A situação foi atualizada.');await load();}catch(e){setError(e instanceof Error?e.message:'Não foi possível encaminhar o pet.');}finally{setBusy(false);}};
 
 return <section className="card"><div className="card-body stack-sm"><h3>Solicitações de atendimento</h3><p className="small muted">Escolha um veterinário da equipe. O acesso ao prontuário só será liberado após autorização do tutor.</p>{error&&<p role="alert" className="small">{error}</p>}{notice&&<p role="status" className="small">{notice}</p>}<label className="field"><span className="label">Filtrar atendimentos</span><select className="select" value={aba} onChange={e=>setAba(e.target.value)}>{Object.entries(rotulos).map(([id,label])=><option key={id} value={id}>{label} ({items.filter(x=>x.status===id).length})</option>)}</select></label>{visiveis.length===0?<p className="small muted">Nenhum atendimento nesta categoria.</p>:visiveis.map(x=><CardAtendimento key={x.id} title={x.title} type={x.type} date={x.date} status={x.status} subtitle={<>{x.petName}<br/>Tutor: {x.tutorEmail}</>}>{['solicitado','encaminhado'].includes(x.status)&&<div className="appointment-actions"><select aria-label="Veterinário responsável" className="select" value={selected[x.id]||''} onChange={e=>setSelected(s=>({...s,[x.id]:e.target.value}))}><option value="">Selecione o veterinário</option>{vets.map(v=><option key={v.id} value={v.id}>{v.name} · {v.crmv}</option>)}</select><button className="btn btn-sm" disabled={busy||!selected[x.id]} onClick={()=>void encaminhar(x.id)}>Encaminhar</button></div>}{x.vetName&&<p className="small">Veterinário: {x.vetName}</p>}</CardAtendimento>)}</div></section>;
}