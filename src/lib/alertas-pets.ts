import type {Animal,RegistroSaude} from '@/types/modelos';
import {hojeLocal,dataCalendarioValida} from './regras-datas';
export interface AlertaAnimal{pet:Animal;ev:RegistroSaude;days:number;}
// Compara dias de calendário local, sem interpretar YYYY-MM-DD como meia-noite UTC.
export const daysUntil=(date:string,agora:Date=new Date()):number=>{
 if(!dataCalendarioValida(date))return Number.NaN;
 const calendario=(value:string)=>new Date(value+'T12:00:00Z').getTime();
 return Math.round((calendario(date)-calendario(hojeLocal(agora)))/864e5);
};
export const obterAlertasPets=(pets:Animal[],windowDays=7):{upcoming:AlertaAnimal[];overdue:AlertaAnimal[]}=>{
 const upcoming:AlertaAnimal[]=[],overdue:AlertaAnimal[]=[];
 for(const pet of pets||[])for(const original of pet.events||[]){
  const ev:RegistroSaude=original.type==='vacina'&&original.status==='realizado'&&typeof original.nextDate==='string'&&dataCalendarioValida(original.nextDate)&&!pet.events.some(e=>e.id!==original.id&&e.type==='vacina'&&e.title.trim().toLowerCase()===original.title.trim().toLowerCase()&&e.date>=String(original.nextDate))?{...original,id:original.id+'-reforco',title:'Reforço: '+original.title,date:original.nextDate,status:'agendado'}:original;
  if(ev.status!=='agendado')continue;
  const days=daysUntil(ev.date);
  if(!Number.isFinite(days))continue;
  if(days<0)overdue.push({pet,ev,days});
  else if(days<=windowDays)upcoming.push({pet,ev,days});
 }
 upcoming.sort((a,b)=>a.days-b.days);
 overdue.sort((a,b)=>a.days-b.days);
 return {upcoming,overdue};
};
export const whenLabel=(days:number):string=>days===0?'É hoje!':days===1?'É amanhã!':`Em ${days} dias`;
export const overdueLabel=(days:number):string=>days===-1?'Atrasado há 1 dia':`Atrasado há ${-days} dias`;
