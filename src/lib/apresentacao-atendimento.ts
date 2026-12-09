import {hojeLocal,dataCalendarioValida} from './regras-datas';
export const TIPOS_ATENDIMENTO:Record<string,string>={vacina:'Vacina',consulta:'Consulta',exame:'Exame',tratamento:'Tratamento'};
export function formatarDataBR(valor?:string|null):string{
 const data=String(valor||'').slice(0,10);
 if(!dataCalendarioValida(data))return 'Não informada';
 const [ano,mes,dia]=data.split('-');return dia+'/'+mes+'/'+ano;
}
export function estadoAtendimento(status:string,date?:string,hoje=hojeLocal()){
 if(status==='realizado')return {label:'Realizado',tone:'success'};
 if(['recusado','recusada','rejected'].includes(status))return {label:'Recusado',tone:'danger'};
 if(status==='reforco')return {label:'Reforço',tone:'warning'};
 if(['autorizado','agendado'].includes(status)){
  if(date&&dataCalendarioValida(date.slice(0,10))&&date.slice(0,10)<hoje)return {label:'Atrasado',tone:'danger'};
  return {label:'Agendado',tone:'info'};
 }
 if(status==='solicitado')return {label:'Solicitado',tone:'warning'};
 if(['pendente','pending','encaminhado','aguardando_autorizacao'].includes(status))return {label:'Pendente',tone:'warning'};
 if(['aceita','accepted'].includes(status))return {label:'Autorizado',tone:'success'};
 return {label:'Não informado',tone:'neutral'};
}
