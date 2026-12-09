// @ts-nocheck — componente migrado gradualmente.
import { useEffect, useState } from 'react';
import { Users, UserRoundCheck, Check, X, RefreshCw } from 'lucide-react';
import Botao from './Botao';
import { buscarCompartilhamentos, convidarTutor, responderConvite, removerCompartilhamento, solicitarTrocaPrincipal, responderTrocaPrincipal } from '@/lib/tutores-api';
import { useNotificacao } from '@/hooks/usar-notificacao';

const estados = { pending:'Convite pendente', accepted:'Tutoria compartilhada', rejected:'Convite recusado' };

const CompartilhamentoPets = ({user,pet,onChanged,onPremium}) => {
 const {toast}=useNotificacao();
 const [shares,setShares]=useState([]);
 const [email,setEmail]=useState('');
 const [open,setOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const refresh=async()=>{try{setShares(await buscarCompartilhamentos());setError('');}catch{setError('Não foi possível carregar os compartilhamentos.');}};
 useEffect(()=>{refresh();},[user.id,pet?.id]);
 const perform=async(action,message)=>{
  setBusy(true);setError('');
  try{await action();await onChanged();await refresh();setOpen(false);setEmail('');toast({title:message});}
  catch(e){setError(e.message||'Não foi possível concluir.');}
  finally{setBusy(false);}
 };
 const visible=pet?shares.filter(s=>s.pet_id===pet.id):shares.filter(s=>s.recipient_id===user.id||s.owner_id===user.id);
 const isOwner=pet && !pet.shared;
 const activeCount=visible.filter(s=>['pending','accepted'].includes(s.status)).length;
 return <div className="stack-sm" aria-label="Compartilhamento de tutoria">
  <div className="row-between">
   <h3 className="row"><Users className="icon"/> Tutoria compartilhada</h3>
   <Botao className="btn btn-ghost btn-icon" disabled={busy} onClick={async()=>{await onChanged();await refresh();}} aria-label="Atualizar compartilhamentos"><RefreshCw className="icon-sm"/></Botao>
  </div>
  {isOwner&&activeCount<3&&<Botao className="btn btn-outline" onClick={()=>setOpen(true)}><Users className="icon-sm"/> Convidar corresponsável</Botao>}
  {!visible.length&&<p className="small muted">{pet?'Este pet ainda não tem outros responsáveis.':'Nenhum convite ou compartilhamento encontrado.'}</p>}
  {visible.map(s=>{
   const incoming=s.recipient_id===user.id;
   const principal=s.owner_id===user.id;
   return <div className="card" key={s.id}><div className="card-body stack-sm">
    <div className="row-between"><strong>{s.pet_name}</strong><span className={s.status==='accepted'?'badge badge-success':'badge'}>{estados[s.status]}</span></div>
    <p className="small muted">{incoming?'Tutor principal':'Corresponsável'}: {incoming?s.owner_email:s.recipient_email}</p>
    {s.status==='pending'&&<div className="row">
     {incoming?<><Botao disabled={busy} onClick={()=>perform(()=>responderConvite(s.id,'accept'),'Convite aceito!')}><Check className="icon-sm"/> Aceitar</Botao><Botao className="btn btn-outline" disabled={busy} onClick={()=>perform(()=>responderConvite(s.id,'reject'),'Convite recusado')}><X className="icon-sm"/> Recusar</Botao></>:principal&&<Botao className="btn btn-outline" disabled={busy} onClick={()=>perform(()=>removerCompartilhamento(s.id),'Convite cancelado')}>Cancelar convite</Botao>}
    </div>}
    {s.status==='accepted'&&<div className="stack-sm">
     {incoming&&s.status_promocao==='pendente'&&<><p className="small">O tutor principal convidou você a assumir essa função. Ele continuará como corresponsável. Os acessos dos veterinários serão revogados até você aprovar novas solicitações.</p><div className="row"><Botao disabled={busy} onClick={()=>perform(()=>responderTrocaPrincipal(s.id,'accept'),'Você é o novo tutor principal!')}>Aceitar mudança</Botao><Botao className="btn btn-outline" disabled={busy} onClick={()=>perform(()=>responderTrocaPrincipal(s.id,'reject'),'Mudança recusada')}>Recusar</Botao></div></>}
     {principal&&<p className="tiny muted">Ao transferir a tutoria principal, os acessos veterinários atuais serão revogados para que o novo tutor autorize novamente.</p>}
     {principal&&<div className="row"><Botao className="btn btn-outline btn-sm" disabled={busy||s.status_promocao==='pendente'} onClick={()=>perform(()=>solicitarTrocaPrincipal(s.id),'Solicitação de mudança enviada')}>Tornar tutor principal</Botao><Botao className="btn btn-outline btn-sm" disabled={busy} onClick={()=>perform(()=>removerCompartilhamento(s.id),'Compartilhamento encerrado')}>Remover acesso</Botao></div>}
     {incoming&&<Botao className="btn btn-outline btn-sm" disabled={busy} onClick={()=>perform(()=>removerCompartilhamento(s.id),'Você deixou de compartilhar a tutoria')}>Sair do compartilhamento</Botao>}
    </div>}
   </div></div>;
  })}
  {error&&<div role="alert" className="alert alert-danger">{error}{error.includes('2 pets')&&<Botao onClick={onPremium} className="btn btn-premium">Ver Premium</Botao>}</div>}
  {open&&pet&&<div className="modal-overlay"><div className="modal" role="dialog" aria-modal="true">
   <div className="modal-header"><h3>Compartilhar tutoria de {pet.name}</h3><Botao className="modal-close" disabled={busy} onClick={()=>setOpen(false)} aria-label="Fechar"><X className="icon"/></Botao></div>
   <form className="stack" onSubmit={e=>{e.preventDefault();perform(()=>convidarTutor(pet.id,email),'Convite enviado!');}}>
    <p className="small muted">O outro tutor só terá acesso após aceitar o convite. Os dois acompanharão o mesmo histórico médico. O plano gratuito permite até dois pets por conta.</p>
    <div className="field"><label className="label" htmlFor="share-email">Email do corresponsável</label><input id="share-email" className="input" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div>
    <Botao className="btn btn-block" type="submit" disabled={busy}>{busy?'Enviando…':'Enviar convite'}</Botao>
   </form>
  </div></div>}
 </div>;
};
export default CompartilhamentoPets;
