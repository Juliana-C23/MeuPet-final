/** Modelos tipados para dados utilizados no MeuPet+. */
export type Perfil='tutor'|'clinic'|'vet';
export type TipoRegistro='vacina'|'exame'|'consulta'|'tratamento';
export type SituacaoRegistro='agendado'|'realizado';
export interface AnexoRegistro{name:string;mime:string;dataUrl:string;}
export interface RegistroSaude{
 id:string;type:TipoRegistro;title:string;date:string;status?:SituacaoRegistro;
 attachments?:AnexoRegistro[];[campo:string]:unknown;
}
export interface FormularioAnimal{
 name:string;species:string;speciesOther?:string;birthDate?:string;adoptionDate?:string;
 breed?:string;weight?:number|string;color?:string;clinicId?:string;
}
export interface Animal extends FormularioAnimal{
 id:string;events:RegistroSaude[];vetIds?:string[];
 ownershipHistory?:{from?:string|null;to?:string|null;at?:string}[];
}
export interface Conta{id:string;email:string;name:string;role:Perfil;}
export interface Clinica{id:string;owner_id:string;name:string;cnpj:string;city:string;specialties:string;photo?:string;}
export interface Veterinario{id:string;clinic_id:string;user_id:string|null;name:string;crmv:string;specialties:string;email:string;}
