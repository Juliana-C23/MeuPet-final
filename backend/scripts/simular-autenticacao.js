// Simulador local de Supabase Auth usado exclusivamente pelos testes de CI.
// O backend continua validando cada bearer token por HTTP, como faz em produção.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
const users=new Map();
const passwords=new Map();
const add=(token,id,email,kind,name,cpf,password='Senha-test-123')=>{
 const user={id,email,email_confirmed_at:new Date().toISOString(),app_metadata:kind==='vet'?{account_kind:'vet'}:{provider:'email'},user_metadata:{name,...(kind==='clinic'?{account_kind:'clinic',cnpj:'11222333000181',city:'Salvador'}:{}),...(cpf?{cpf}:{})}};
 users.set(token,user);
 passwords.set(email,password);
 return user;
};
add('test-tutor-a','11111111-1111-4111-8111-111111111111','tutor-a@example.test','tutor','Tutor A','52998224725');
add('test-tutor-b','22222222-2222-4222-8222-222222222222','tutor-b@example.test','tutor','Tutor B','11144477735');
add('test-clinic','33333333-3333-4333-8333-333333333333','clinic@example.test','clinic','Clínica Teste');
const respond=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body));};
createServer(async(req,res)=>{
 if(req.url?.startsWith('/auth/v1/token?grant_type=password')&&req.method==='POST'){
  let body='';for await(const part of req)body+=part;
  const {email,password}=JSON.parse(body);
  const user=[...users.values()].find(u=>u.email===email);
  if(!user||passwords.get(email)!==password)return respond(res,400,{error:'invalid_grant',error_description:'Invalid login credentials'});
  return respond(res,200,{access_token:'verified',token_type:'bearer',expires_in:3600,refresh_token:'verified-refresh',user});
 }
 if(req.url==='/auth/v1/user'&&req.method==='GET'){
  const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
  if(!users.has(token))return respond(res,401,{error:'invalid_token',msg:'Invalid JWT'});
  return respond(res,200,users.get(token));
 }
 if(req.url==='/auth/v1/admin/users'&&req.method==='POST'){
  const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
  if(token!=='test-service-role')return respond(res,403,{message:'Admin only'});
  let body='';for await(const part of req)body+=part;
  const data=JSON.parse(body);
  if([...users.values()].some(u=>u.email===data.email))return respond(res,422,{message:'User already registered'});
  const id=randomUUID();
  const user=add('test-vet-'+id,id,data.email,'vet',data.user_metadata?.name||'Veterinário',null,data.password);
  return respond(res,200,user);
 }
 if(req.url?.startsWith('/auth/v1/admin/users/')&&req.method==='GET'){
  const id=decodeURIComponent(new URL(req.url,'http://localhost').pathname.split('/').pop());
  for(const user of users.values())if(user.id===id)return respond(res,200,{user});
  return respond(res,404,{error:'user_not_found'});
 }
  if(req.url?.startsWith('/auth/v1/admin/users/')&&req.method==='DELETE'){
  const id=decodeURIComponent(new URL(req.url,'http://localhost').pathname.split('/').pop());
  for(const [token,user] of users)if(user.id===id)users.delete(token);
  return respond(res,200,{});
 }
 if(req.url?.startsWith('/test/token?email=')){
  const email=new URL(req.url,'http://localhost').searchParams.get('email');
  for(const [token,user] of users)if(user.email===email)return respond(res,200,{token});
  return respond(res,404,{error:'not_found'});
 }
 console.error('Rota não simulada:',req.method,req.url);
 return respond(res,404,{error:'not_found',path:req.url});
}).listen(3002,'127.0.0.1',()=>console.log('Simulador de autenticação pronto.'));
