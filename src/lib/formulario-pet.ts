import type {FormularioAnimal} from '@/types/modelos';
import {hojeLocal,validarDatasAnimal} from './regras-datas';
export const validarFormularioPet=(form:FormularioAnimal,hoje:string=hojeLocal()):string|null=>{
 if(form.species==='other'&&!form.speciesOther?.trim())return 'Informe qual é a espécie';
 if(!form.name?.trim()||!form.species)return 'Preencha nome e espécie';
 const erroData=validarDatasAnimal(form,hoje);
 if(erroData)return erroData;
 if(form.weight!==undefined&&form.weight!==null&&String(form.weight).trim()!==''){
  const peso=Number(form.weight);
  if(!Number.isFinite(peso)||peso<=0||peso>99999.99)return 'O peso do animal deve ser maior que zero';
 }
 return null;
};
