// @ts-nocheck
import {useEffect,useState} from 'react';
import {SituacaoAtendimento} from './CardAtendimento';
import {api} from '@/lib/conexao';

export default function SolicitacoesVeterinarias({role,onChanged,petId}) {
 const [items,setItems]=useState([]);
 const [selectedPets,setSelectedPets]=useState({});
 const [pets,setPets]=useState([]);
 const [tutorEmail,setTutorEmail]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const load=async()=>{try{
  setItems(await api(role==='vet'?'/vet/patient-requests':'/pet/vet-requests'));
  if(role==='tutor') {
   const dados=await api('/pets');
   setPets(dados.filter(p=>!p.shared).map(p=>({id:p.id,name:p.data?.name||'Pet sem nome'})));
  }
 }catch(e){setError(e.message);}};
 useEffect(()=>{load();const timer=window.setInterval(()=>{if(!busy&&document.visibilityState==='visible')load();},15000);return ()=>window.clearInterval(timer);},[role,busy]);
 const revogar=async(item)=>{
  if(busy||!window.confirm('Retirar o acesso de '+item.vetName+' ao prontuário de '+item.petName+'? Os atendimentos pendentes voltarão à clínica. O histórico será preservado.'))return;
  setBusy(true);setError('');setNotice('');
  try{await api('/pet/vet-requests/'+encodeURIComponent(item.id)+'/revoke',{method:'POST'});await load();await onChanged?.();setNotice('Acesso ao prontuário retirado.');}
  catch(e){setError(e.message);}finally{setBusy(false);}
 };
 const visiveis=role==='tutor'&&petId?items.filter(item=>!item.petId||item.petId===petId):items;
 const solicitar=async(e)=>{
  e.preventDefault();setBusy(true);setError('');setNotice('');
  try{await api('/vet/patient-requests',{method:'POST',body:JSON.stringify({tutorEmail:tutorEmail.trim().toLowerCase()})});setNotice('Solicitação enviada. Aguarde a aprovação do tutor.');setTutorEmail('');await load();}
  catch(e){setError(e.message);}finally{setBusy(false);}
 };
 const responder=async(id,action)=>{
  const pedido=items.find(item=>item.id===id);
  if(action==='accept'&&!pedido?.petId&&!selectedPets[id]){setError('Selecione o pet que receberá a autorização.');return;}
  setBusy(true);setError('');
  try{await api('/pet/vet-requests/'+encodeURIComponent(id)+'/respond',{method:'POST',body:JSON.stringify({action,...(action==='accept'?{petId:selectedPets[id]}:{})})});await load();await onChanged?.();}
  catch(e){setError(e.message);}finally{setBusy(false);}
 };
 return <div className="card"><div className="card-body stack-sm">
  <h3>{role==='vet'?'Solicitar acesso a um paciente':'Acesso ao prontuário'}</h3>
  {role==='vet'&&<>
   <p className="small muted">Informe o e-mail do tutor. A solicitação aparecerá na conta dele, onde poderá escolher o pet e autorizar o acesso ao prontuário. Nenhum dado do pet será liberado antes disso.</p>
   <form className="stack-sm" onSubmit={solicitar}>
    <label className="label" htmlFor="email-tutor-acesso">E-mail do tutor</label>
    <input className="input" id="email-tutor-acesso" type="email" required value={tutorEmail} onChange={e=>setTutorEmail(e.target.value)}/>
    <button className="btn" type="submit" disabled={busy}>Enviar solicitação</button>
   </form>
  </>}
  {role==='tutor'&&<p className="small muted">Gerencie quem pode consultar o histórico de saúde do pet. Você pode retirar uma autorização a qualquer momento.</p>}
  {notice&&<p role="status" className="small">{notice}</p>}
  {error&&<p role="alert" className="small" style={{color:'var(--destructive)'}}>{error}</p>}
  {visiveis.length===0?<p className="small muted">Nenhuma solicitação ou autorização ativa.</p>:visiveis.map(item=><div key={item.id} className="appointment-permission row-between">
   <div><p className="bold">{item.petName || 'Solicitação de acesso ao prontuário'}</p>{role==='tutor'&&<p className="small">{item.vetName} · {item.clinicName}</p>}<SituacaoAtendimento status={item.status}/></div>
   {role==='tutor'&&['aceita','accepted'].includes(item.status)&&<button type="button" className="btn btn-outline btn-sm action-danger" disabled={busy} onClick={()=>revogar(item)}>Retirar acesso</button>}
   {role==='tutor'&&(item.status==='pendente'||item.status==='pending')&&<div className="stack-sm">
    {!item.petId&&<label className="field"><span className="label">Pet a autorizar</span><select className="select" aria-label="Selecione o pet para autorizar" value={selectedPets[item.id]||''} onChange={e=>setSelectedPets(current=>({...current,[item.id]:e.target.value}))}><option value="">Selecione um pet</option>{pets.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
    <div className="row"><button className="btn btn-sm" disabled={busy||(!item.petId&&!selectedPets[item.id])} onClick={()=>responder(item.id,'accept')}>Autorizar</button><button className="btn btn-sm btn-outline" disabled={busy} onClick={()=>responder(item.id,'reject')}>Recusar</button></div>
   </div>}
  </div>)}
 </div></div>;
}
