import {useEffect,useState} from 'react';
import {traduzirMensagem} from '@/lib/traduzir-mensagens';
export interface Notificacao{
 id:number;title?:string;description?:string;variant?:'destructive'|'default';open?:boolean;
}
type DadosNotificacao=Omit<Notificacao,'id'> & {duration?:number};
let notificacoes:Notificacao[]=[];
const ouvintes=new Set<(lista:Notificacao[])=>void>();
let identificador=0;
const emitir=()=>ouvintes.forEach(ouvinte=>ouvinte([...notificacoes]));
export const toast=({title,description,variant,duration=3500}:DadosNotificacao):number=>{
 const id=++identificador;
 notificacoes=[{id,title:traduzirMensagem(title),description:traduzirMensagem(description),variant},...notificacoes].slice(0,3);
 emitir();
 setTimeout(()=>{notificacoes=notificacoes.filter(n=>n.id!==id);emitir();},duration);
 return id;
};
export const useNotificacao=()=>{
 const [toasts,definirToasts]=useState<Notificacao[]>(notificacoes);
 useEffect(()=>{ouvintes.add(definirToasts);return ()=>{ouvintes.delete(definirToasts);};},[]);
 return {toasts,toast};
};
