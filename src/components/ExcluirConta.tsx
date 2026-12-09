// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { api } from '@/lib/conexao';
import CampoSenha from './CampoSenha';

const avisos = {
 tutor: 'Seus pets, exames, consultas, vacinas, anexos e transferências vinculados à sua conta serão excluídos. O histórico de pets já transferidos a outros tutores será preservado sem identificar sua conta.',
 vet: 'Seu acesso profissional será excluído. Os pets deixarão de estar vinculados a você, mas seus históricos médicos serão preservados para os tutores.',
 clinic: 'Sua clínica e as contas dos veterinários cadastrados por ela serão excluídas. Os tutores manterão seus pets e registros médicos, mas perderão o vínculo com esta clínica e sua equipe.'
};

export default function ExcluirConta({role,email,onDeleted}) {
 const [aberto, definirAberto]=useState(false);
 const [confirmacao, definirConfirmacao]=useState('');
 const [senha, definirSenha]=useState('');
 const [processando, definirProcessando]=useState(false);
 const [erro, definirErro]=useState('');
 const fechar=()=>{
  if(processando)return;
  definirAberto(false); definirConfirmacao(''); definirSenha(''); definirErro('');
 };
 const excluir=async(evento)=>{
  evento.preventDefault();
  if(confirmacao.trim().toLowerCase()!==email.toLowerCase())return;
  definirProcessando(true); definirErro('');
  try{
   await api('/account',{method:'DELETE',body:JSON.stringify({confirmEmail:confirmacao.trim(),password:senha})});
   await onDeleted();
  }catch(e){
   definirErro(e.message||'Não foi possível concluir a exclusão.');
   definirProcessando(false);
  }
 };
 return <>
  <button type="button" className="sidebar-item" style={{color:'var(--destructive)'}} onClick={()=>definirAberto(true)}>
   <Trash2 className="icon" /><span>Excluir conta</span>
  </button>
  {aberto&&<div className="modal-overlay" onClick={fechar}>
   <div className="modal" role="dialog" aria-modal="true" aria-labelledby="excluir-conta-titulo" onClick={e=>e.stopPropagation()}>
    <div className="modal-header">
     <h3 id="excluir-conta-titulo">Excluir conta permanentemente</h3>
     <button type="button" className="modal-close" disabled={processando} aria-label="Fechar" onClick={fechar}><X className="icon"/></button>
    </div>
    <form className="stack-sm" onSubmit={excluir}>
     <p className="row small"><AlertTriangle className="icon-sm"/> Esta ação não pode ser desfeita.</p>
     <p className="small">{avisos[role]}</p>
     <p className="small">Para confirmar, digite seu e-mail: <strong>{email}</strong></p>
     <label className="label" htmlFor="email-exclusao">Confirmar e-mail</label>
     <input id="email-exclusao" className="input" type="email" autoComplete="off" required value={confirmacao} onChange={e=>definirConfirmacao(e.target.value)} disabled={processando}/>
     <label className="label" htmlFor="senha-exclusao">Senha da conta *</label>
     <CampoSenha id="senha-exclusao" value={senha} onChange={e=>definirSenha(e.target.value)} />
     {erro&&<p role="alert" className="small" style={{color:'var(--destructive)'}}>{erro}</p>}
     <div className="row">
      <button className="btn" type="submit" style={{background:'#b91c1c',color:'#ffffff',opacity:1,visibility:'visible'}} disabled={processando||!senha||confirmacao.trim().toLowerCase()!==email.toLowerCase()}>{processando?'Excluindo…':'Excluir definitivamente'}</button>
      <button className="btn btn-outline" type="button" onClick={fechar} disabled={processando}>Cancelar</button>
     </div>
    </form>
   </div>
  </div>}
 </>;
}
