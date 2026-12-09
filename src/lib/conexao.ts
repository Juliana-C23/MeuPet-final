import { createClient } from '@supabase/supabase-js';
const supabaseUrl=import.meta.env.VITE_SUPABASE_URL;
const supabaseKey=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if(!supabaseUrl||!supabaseKey) throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no arquivo .env.');
// Cada aba tem sua própria sessão. O identificador fica no sessionStorage
// para que a mesma conta continue conectada ao atualizar a página.
// Uma chave exclusiva também impede a sincronização via BroadcastChannel.
const tabIdKey = 'meupet-auth-tab-id';
let tabId = window.sessionStorage.getItem(tabIdKey);
if (!tabId) {
  tabId = window.crypto.randomUUID();
  window.sessionStorage.setItem(tabIdKey, tabId);
}
export const supabase=createClient(supabaseUrl,supabaseKey,{
 auth:{
  storage:window.sessionStorage,
  storageKey:'meupet-auth-'+tabId,
  persistSession:true,
  autoRefreshToken:true,
  detectSessionInUrl:true
 }
});
const API_URL=(import.meta.env.VITE_API_URL||'http://localhost:3001/api').replace(/\/$/,'');
export async function api(path: string,options: RequestInit = {}){
 const {data:{session},error:sessionError}=await supabase.auth.getSession();
 if(sessionError)throw sessionError;
 if(!session?.access_token)throw new Error('Faça login para continuar.');
 const headers = new Headers(options.headers);
 headers.set('Content-Type','application/json');
 headers.set('Authorization','Bearer '+session.access_token);
 let response: Response;
 try{
  response=await fetch(API_URL+path,{
   ...options,
   headers
  });
 }catch{
  throw new Error('Não foi possível conectar ao backend. Confirme se a API MySQL está iniciada.');
 }
 const data=await response.json().catch(()=>null);
 if(!response.ok)throw new Error(data?.error||'Não foi possível concluir a operação.');
 return data;
}
export const backend={
 auth:supabase.auth,
 async rpc(name: string,args: {p_cpf?: string} = {}){
  try{
   if(name==='cpf_available'){
    const response=await fetch(API_URL+'/cpf-available',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cpf:args.p_cpf||''})});
    const data=await response.json();
    if(!response.ok)throw new Error(data?.error||'Não foi possível verificar CPF.');
    return {data:data.available,error:null};
   }
   if(name==='clinic_directory')return {data:await api('/directory'),error:null};
   if(name==='vet_patients')return {data:await api('/vet/patients'),error:null};
   return {data:null,error:new Error('Operação não implementada: '+name)};
  }catch(error){return {data:null,error};}
 }
};
