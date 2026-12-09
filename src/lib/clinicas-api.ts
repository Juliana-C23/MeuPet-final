// @ts-nocheck — migração inicial com tipagem incremental.
import { api } from '@/lib/conexao';
export const buscarMinhaClinica = async user => {
  if (user.user_metadata?.account_kind !== 'clinic') return null;
  const data = await api('/clinic/me');
  return data ? {...data,email:user.email} : null;
};
export const buscarMeuVeterinario = async user => {
  if (user.app_metadata?.account_kind !== 'vet') return null;
  const data = await api('/vet/me');
  return data ? {...data,loginEmail:user.email} : null;
};
export const buscarEquipeClinica = () => api('/clinic/team');
export const salvarVeterinarioClinica = (clinicId, form, id) =>
  api(id ? '/clinic/vets/'+encodeURIComponent(id) : '/clinic/vets',{
    method:id?'PUT':'POST',
    body:JSON.stringify({
      name:form.name,crmv:form.crmv,specialties:form.specialties,
      bio:form.bio,photo:form.photo,...(!id?{email:form.email,password:form.password}:{})
    })
  });

export const excluirVeterinarioClinica = (id,nome,clinicPassword) => api('/clinic/vets/'+encodeURIComponent(id),{
  method:'DELETE',body:JSON.stringify({confirmName:nome,clinicPassword})
});
