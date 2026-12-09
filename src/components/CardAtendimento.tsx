import type {ReactNode} from 'react';
import {CalendarDays,FileHeart,Pill,Stethoscope,Syringe} from 'lucide-react';
import {estadoAtendimento,formatarDataBR,TIPOS_ATENDIMENTO} from '@/lib/apresentacao-atendimento';
export function SituacaoAtendimento({status,date}:{status:string;date?:string}){
 const estado=estadoAtendimento(status,date);
 return <span className={'badge status-'+estado.tone}>{estado.label}</span>;
}
export default function CardAtendimento({title,type,date,status,subtitle,children,actions}:{title:string;type:string;date?:string;status:string;subtitle?:ReactNode;children?:ReactNode;actions?:ReactNode}){
 const Icon=type==='vacina'?Syringe:type==='consulta'?Stethoscope:type==='tratamento'?Pill:FileHeart;
 const estado=estadoAtendimento(status,date);
 return <article className={'card event-card appointment-card tone-'+estado.tone}><div className="card-body stack-sm">
  <div className="appointment-heading"><div className="appointment-identity"><span className="event-icon"><Icon className="icon"/></span><div className="appointment-copy"><p className="tiny muted">{TIPOS_ATENDIMENTO[type]||'Atendimento'}</p><h4 className="appointment-title">{title}</h4>{date&&<p className="small muted row"><CalendarDays className="icon-sm"/>{formatarDataBR(date)}</p>}{subtitle&&<div className="small muted">{subtitle}</div>}</div></div><SituacaoAtendimento status={status} date={date}/></div>
  {children}{actions&&<div className="appointment-actions">{actions}</div>}
 </div></article>;
}
