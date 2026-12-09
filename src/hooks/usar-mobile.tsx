import {useEffect,useState} from 'react';
const LIMITE_MOBILE=768;
export function useIsMobile():boolean{
 const [mobile,definirMobile]=useState(false);
 useEffect(()=>{
  const consulta=window.matchMedia(`(max-width: ${LIMITE_MOBILE-1}px)`);
  const atualizar=()=>definirMobile(window.innerWidth<LIMITE_MOBILE);
  consulta.addEventListener('change',atualizar);
  atualizar();
  return ()=>consulta.removeEventListener('change',atualizar);
 },[]);
 return mobile;
}
