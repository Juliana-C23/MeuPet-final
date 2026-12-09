// @ts-nocheck — migração inicial com tipagem incremental.
import { api } from '@/lib/conexao';
const petCache = new Map();
export const petsEmCache = email => petCache.get(email);
export const limparCacheTutor = email => petCache.delete(email);
export const buscarPetsDoTutor = async email => {
  const rows = await api('/pets');
  const pets = rows.map(row => ({ ...row.data, id: row.id, ownershipHistory: row.ownership_history,shared:Boolean(row.shared) }));
  petCache.set(email, pets);
  return pets;
};
export const salvarPetsDoTutor = async (email,pets) => {
  await api('/pets', {method:'PUT',body:JSON.stringify({pets:pets.map(({ownershipHistory,shared,...pet})=>pet)})});
  return buscarPetsDoTutor(email);
};
export const buscarCompartilhamentos = () => api('/shares');
export const convidarTutor = (petId,email) => api('/shares',{method:'POST',body:JSON.stringify({petId,email})});
export const responderConvite = (id,action) => api('/shares/'+encodeURIComponent(id)+'/respond',{method:'POST',body:JSON.stringify({action})});
export const removerCompartilhamento = id => api('/shares/'+encodeURIComponent(id),{method:'DELETE'});
export const solicitarTrocaPrincipal = id => api('/shares/'+encodeURIComponent(id)+'/promote',{method:'POST'});
export const responderTrocaPrincipal = (id,action) => api('/shares/'+encodeURIComponent(id)+'/promote/respond',{method:'POST',body:JSON.stringify({action})});
export const buscarPerfilTutor = () => api('/profile').then(row=>({phone:row.phone,birthDate:row.birth_date || '',photo:row.photo || ''}));
export const salvarPerfilTutor = (user,profile) => api('/profile',{method:'PUT',body:JSON.stringify({phone:profile.phone || '',birth_date:profile.birthDate || null,photo:profile.photo || ''})});
export const tutorAutenticado = user => ({id:user.id,email:user.email,name:user.user_metadata?.name || 'Tutor'});
