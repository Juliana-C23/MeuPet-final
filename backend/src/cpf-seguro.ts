import {createCipheriv,createDecipheriv,createHmac,randomBytes} from 'node:crypto';
import {cpfValido} from './cpf.ts';

// Chave exclusiva do servidor; nunca use VITE_ nem publique no GitHub.
export function criarProtecaoCpf(chave=process.env.CPF_CRYPTO_KEY){
 if(!chave||! /^[0-9a-f]{64}$/i.test(chave))throw new Error('Configure CPF_CRYPTO_KEY com 32 bytes aleatórios em hexadecimal no backend/.env.');
 const raiz=Buffer.from(chave,'hex');
 const derivar=(contexto:string)=>createHmac('sha256',raiz).update('meupet/cpf/v1/'+contexto).digest();
 const aes=derivar('aes'),hmac=derivar('indice');
 const normalizar=(cpf:string)=>{const digitos=cpf.replace(/\D/g,'');if(!cpfValido(digitos))throw new Error('CPF inválido.');return digitos;};
 const indice=(cpf:string)=>createHmac('sha256',hmac).update(normalizar(cpf)).digest('hex');
 function cifrar(cpf:string,id:string){
  const iv=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',aes,iv);
  cipher.setAAD(Buffer.from('meupet/cpf/v1/'+id));
  const dados=Buffer.concat([cipher.update(normalizar(cpf),'utf8'),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),dados]).toString('base64');
 }
 function decifrar(valor:string,id:string){
  const bytes=Buffer.from(valor,'base64');
  if(bytes.length!==39)throw new Error('CPF protegido inválido.');
  const decipher=createDecipheriv('aes-256-gcm',aes,bytes.subarray(0,12));
  decipher.setAAD(Buffer.from('meupet/cpf/v1/'+id));
  decipher.setAuthTag(bytes.subarray(12,28));
  return normalizar(Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString('utf8'));
 }
 return {indice,cifrar,decifrar};
}
