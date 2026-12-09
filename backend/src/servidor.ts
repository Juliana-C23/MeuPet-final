// @ts-nocheck — migração da API existente; tipagem interna será refinada.
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import { mysqlConfig } from './mysql-config.ts';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import { cpfValido } from './cpf.ts';
import { criarProtecaoCpf } from './cpf-seguro.ts';
const protecaoCpf=criarProtecaoCpf();
import { cnpjValido } from './cnpj.ts';
import {dataNascimentoValida,validarDatasAnimal,validarDatasRegistro} from '../../src/lib/regras-datas.ts';

const app=express();
const supabaseUrl=process.env.SUPABASE_URL;
const supabaseKey=process.env.SUPABASE_PUBLISHABLE_KEY;
const serviceRoleKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!supabaseUrl||!supabaseKey) throw new Error('Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY no backend/.env');
const authClient=createClient(supabaseUrl,supabaseKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const adminClient=serviceRoleKey ? createClient(supabaseUrl,serviceRoleKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}) : null;
// Pool pequeno para hospedagens MySQL com limite de conexões por usuário.
// maxIdle=0 permite que mysql2 encerre a conexão ociosa após idleTimeout.
const pool=mysql.createPool({
 ...mysqlConfig(),
 waitForConnections:true,
 connectionLimit:1,
 maxIdle:0,
 idleTimeout:10000,
 queueLimit:0,
 dateStrings:true
});
app.use(cors({origin:(process.env.FRONTEND_ORIGIN||'http://localhost:8080').split(',').map(s=>s.trim())}));
app.use(express.json({limit:'22mb'}));
// As colunas físicas estão em português. Só a resposta da API mantém
// os nomes de propriedade do frontend, sem criar tabelas/views duplicadas.
const nomeDaApi = {
 contas:{id_conta:'id',tipo_conta:'role',nome:'name',telefone:'phone',data_nascimento:'birth_date',foto_perfil:'photo',criado_em:'created_at'},
 clinicas:{id_clinica:'id',id_conta_responsavel:'owner_id',nome:'name',cidade:'city',especialidades:'specialties',foto:'photo',criado_em:'created_at'},
 veterinarios:{id_veterinario:'id',id_clinica:'clinic_id',id_conta:'user_id',nome:'name',especialidades:'specialties',biografia:'bio',foto:'photo',criado_em:'created_at'},
 animais:{id_animal:'id',id_tutor:'owner_id',ficha_completa:'data',historico_titularidade:'ownership_history',criado_em:'created_at'}
};
const tipoParaBanco = {tutor:'tutor',clinic:'clinica',vet:'veterinario'};
const tipoParaApi = {tutor:'tutor',clinica:'clinic',veterinario:'vet'};
const situacaoParaApi = {pendente:'pending',aceita:'accepted',recusada:'rejected'};
const sql=async(db,q,params=[])=>{
 const resultado=(await db.execute(q,params))[0];
 if(!Array.isArray(resultado))return resultado;
 const tabela=(/\bFROM\s+(contas|clinicas|veterinarios|animais)\b/i.exec(q)||[])[1];
 const mapa=nomeDaApi[tabela]||{};
 return resultado.map(linha=>{
  const traduzida={};
  for(const [campo,valor] of Object.entries(linha)){
   const nome=mapa[campo]||campo;
   traduzida[nome]=nome==='role' ? (tipoParaApi[valor]||valor) : nome==='status' ? (situacaoParaApi[valor]||valor) : valor;
  }
  return traduzida;
 });
};
const fail=(status,message)=>{const e=new Error(message);e.status=status;throw e;};
const mail=v=>String(v||'').trim().toLowerCase();
const parsed=v=>typeof v==='string'?JSON.parse(v):v;
const auth=async(req,res,next)=>{
 try {
  const bearer=req.headers.authorization||'';
  if(!/^Bearer\s+\S+$/i.test(bearer))fail(401,'Entre na sua conta.');
  const jwt=bearer.replace(/^Bearer\s+/i,'');
  const {data,error}=await authClient.auth.getUser(jwt);
  if(error||!data.user||!data.user.email||!data.user.email_confirmed_at)fail(401,'Sua sessão não é válida ou o email ainda não foi confirmado.');
  const identity=data.user;
  const user=await tx(async db=>{
   let [account]=await sql(db,'SELECT * FROM contas WHERE id_conta=? FOR UPDATE',[identity.id]);
   if(!account){
    const kind=identity.app_metadata?.account_kind==='vet'?'vet':identity.user_metadata?.account_kind==='clinic'?'clinic':'tutor';
    if(kind==='vet')fail(403,'Acesso veterinário não vinculado a uma clínica.');
    const clean=kind==='tutor'?String(identity.user_metadata?.cpf||'').replace(/\D/g,''):null;
    if(kind==='tutor'&&!cpfValido(clean))fail(400,'Esta conta precisa ter um CPF válido no Supabase para continuar.');
    const name=String(identity.user_metadata?.name||identity.user_metadata?.full_name||identity.email.split('@')[0]).trim().slice(0,150);
    await sql(db,'INSERT INTO contas(id_conta,email,tipo_conta,nome,cpf_criptografado,cpf_indice) VALUES(?,?,?,?,?,?)',[identity.id,mail(identity.email),tipoParaBanco[kind],name,clean?protecaoCpf.cifrar(clean,identity.id):null,clean?protecaoCpf.indice(clean):null]);
    if(kind==='clinic'){
     const cnpj=String(identity.user_metadata?.cnpj||'').replace(/\D/g,'');
     if(!cnpjValido(cnpj))fail(400,'CNPJ inválido.');
     await sql(db,'INSERT INTO clinicas(id_clinica,id_conta_responsavel,nome,cnpj,cidade) VALUES(?,?,?,?,?)',[randomUUID(),identity.id,name,cnpj,String(identity.user_metadata?.city||'').slice(0,150)]);
    }
    [account]=await sql(db,'SELECT * FROM contas WHERE id_conta=?',[identity.id]);
   }
   if(account.email!==mail(identity.email))await sql(db,'UPDATE contas SET email=? WHERE id_conta=?',[mail(identity.email),identity.id]);
   if(account.role==='vet' && identity.app_metadata?.account_kind!=='vet')fail(403,'Conta veterinária não autorizada pelo provedor de autenticação.');
   return {...account,email:mail(identity.email)};
  });
  req.user=user;
  next();
 }catch(e){next(e);}
};
const role=expected=>(req,res,next)=>req.user.role===expected?next():next(Object.assign(new Error('Acesso não autorizado.'),{status:403}));
const tx=async fn=>{const conn=await pool.getConnection();try{await conn.beginTransaction();const value=await fn(conn);await conn.commit();return value;}catch(e){await conn.rollback();throw e;}finally{conn.release();}};
app.get('/api/health',async(req,res,next)=>{try{await sql(pool,'SELECT 1');res.json({ok:true});}catch(e){next(e);}});
app.get('/api/auth/me',auth,(req,res)=>res.json({user:{id:req.user.id,email:req.user.email,name:req.user.name,role:req.user.role}}));
app.get('/api/cnpj-available',async(req,res,next)=>{try{const cnpj=String(req.query.cnpj||'').replace(/\D/g,'');const rows=await sql(pool,'SELECT id_clinica FROM clinicas WHERE cnpj=?',[cnpj]);res.json({available:cnpjValido(cnpj)&&rows.length===0});}catch(e){next(e);}});
app.post('/api/cpf-available',async(req,res,next)=>{try{const cpf=String(req.body?.cpf||'').replace(/\D/g,'');if(!cpfValido(cpf))return res.json({available:false});const rows=await sql(pool,'SELECT id_conta FROM contas WHERE cpf_indice=?',[protecaoCpf.indice(cpf)]);res.json({available:rows.length===0});}catch(e){next(e);}});
app.get('/api/profile',auth,role('tutor'),(req,res)=>res.json({phone:req.user.phone,birth_date:req.user.birth_date,photo:req.user.photo || ''}));
app.put('/api/profile',auth,role('tutor'),async(req,res,next)=>{try{
 const nascimento=req.body?.birth_date;
 if(nascimento!==null&&nascimento!==undefined&&nascimento!==''&&!dataNascimentoValida(nascimento))
  fail(400,'A data de nascimento do tutor deve ser válida e não pode ser no futuro.');
 const telefone=String(req.body?.phone||'').replace(/\D/g,'');
 if(telefone && !/^\d{10,11}$/.test(telefone))fail(400,'Informe um telefone com DDD e 10 ou 11 dígitos.');
 const photo=req.body?.photo || '';
 if(typeof photo!=='string'||photo.length>1400000||(photo&&!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)))
  fail(400,'A foto deve ser JPG, PNG ou WebP e ter até 1 MB.');
 await sql(pool,'UPDATE contas SET telefone=?,data_nascimento=?,foto_perfil=? WHERE id_conta=?',[String(req.body.phone||''),nascimento||null,photo,req.user.id]);res.json({ok:true});
}catch(e){next(e);}});

const carregarRegistrosSaude = async (db,idAnimal)=>{
 const [registros]=await db.execute(
  'SELECT id_registro,tipo_registro,titulo,data_registro,situacao,data_realizacao,resultado,diagnostico,observacoes,detalhes_complementares FROM registros_saude WHERE id_animal=? ORDER BY data_registro,criado_em',
  [idAnimal]
 );
 const [anexos]=await db.execute(
  'SELECT an.id_registro,an.nome_arquivo,an.tipo_arquivo,an.conteudo_arquivo FROM anexos_registros an JOIN registros_saude r ON r.id_registro=an.id_registro WHERE r.id_animal=? ORDER BY an.criado_em',
  [idAnimal]
 );
 return registros.map(registro=>{
  const detalhes=parsed(registro.detalhes_complementares)||{};
  return {...detalhes,id:registro.id_registro,type:registro.tipo_registro,title:registro.titulo,
   date:registro.data_registro,status:registro.situacao,
   // Compatibilidade com registros antigos: alguns campos também foram gravados
   // nas colunas próprias antes de os detalhes complementares serem padronizados.
   result:detalhes.result??registro.resultado??null,
   diagnosis:detalhes.diagnosis??registro.diagnostico??null,
   notes:detalhes.notes??registro.observacoes??null,
   ...(registro.data_realizacao?{doneAt:new Date(registro.data_realizacao).toISOString()}:{}),
   attachments:anexos.filter(a=>a.id_registro===registro.id_registro).map(a=>({name:a.nome_arquivo,mime:a.tipo_arquivo,dataUrl:a.conteudo_arquivo}))};
 });
};
const gravarRegistrosSaude = async (db,idAnimal,eventos)=>{
 // Registros concluídos não podem ser apagados ou alterados por chamadas
 // diretas à API, mesmo que a interface impeça a exclusão pelo botão.
 const encaminhamentos=await carregarAtendimentosTutor(db,idAnimal);
 const idsEncaminhamentos=new Set(encaminhamentos.map(e=>e.id));
 // Encaminhamentos são gerenciados por rotas próprias, não pelo salvamento da ficha.
 eventos=eventos.filter(e=>!idsEncaminhamentos.has(e.id));
 if(eventos.some(e=>e.encaminhamento))fail(400,'Encaminhamento inválido.');
 const anteriores=await carregarRegistrosSaude(db,idAnimal);
 const atuais=new Map(eventos.map(evento=>[evento.id,evento]));
 for(const anterior of anteriores){
  if(anterior.status!=='realizado')continue;
  const recebido=atuais.get(anterior.id);
  // Compara todos os campos, inclusive dose, reforço, laboratório, prescrição
  // e quaisquer detalhes complementares. O cliente não pode alterar um
  // registro realizado adicionando ou modificando campos fora desta lista.
  if(!isDeepStrictEqual(recebido,anterior))
   fail(409,'Registros médicos realizados não podem ser alterados ou excluídos.');
 }
 // Registros já realizados devem manter as linhas, anexos e datas de criação originais.
 await db.execute('DELETE FROM registros_saude WHERE id_animal=? AND situacao="agendado"',[idAnimal]);
 const concluidos=new Set(anteriores.filter(evento=>evento.status==='realizado').map(evento=>evento.id));
 for(const evento of eventos){
  if(concluidos.has(evento.id))continue;
  if(!/^[0-9a-f-]{36}$/i.test(evento.id||'')||
     !['consulta','exame','vacina','tratamento'].includes(evento.type)||
     !/^\d{4}-\d{2}-\d{2}$/.test(String(evento.date||'').slice(0,10))||
     !['agendado','realizado'].includes(evento.status||'agendado')||
     !String(evento.title||'').trim())fail(400,'Registro de saúde inválido.');
  const anexos=Array.isArray(evento.attachments)?evento.attachments:[];
  const {attachments,...detalhes}=evento;
  await db.execute(
   'INSERT INTO registros_saude (id_registro,id_animal,tipo_registro,titulo,data_registro,situacao,data_realizacao,resultado,diagnostico,observacoes,detalhes_complementares) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
   [evento.id,idAnimal,evento.type,String(evento.title).slice(0,200),String(evento.date).slice(0,10),
    evento.status||'agendado',evento.doneAt?new Date(evento.doneAt):null,
    evento.result||null,evento.diagnosis||null,evento.notes||null,JSON.stringify(detalhes)]
  );
  for(const arquivo of anexos){
   if(!arquivo||typeof arquivo.dataUrl!=='string'||arquivo.dataUrl.length>15*1024*1024)fail(400,'Anexo inválido ou muito grande.');
   await db.execute(
    'INSERT INTO anexos_registros (id_anexo,id_registro,nome_arquivo,tipo_arquivo,conteudo_arquivo) VALUES (?,?,?,?,?)',
    [randomUUID(),evento.id,String(arquivo.name||'Anexo').slice(0,255),String(arquivo.mime||'application/octet-stream').slice(0,100),arquivo.dataUrl]
   );
  }
 }
};
const carregarAtendimentosTutor=async(db,idAnimal)=>{
 const rows=await sql(db,`SELECT e.id_atendimento id,e.tipo_atendimento type,e.titulo title,e.data_solicitada date,CASE WHEN e.situacao='realizado' THEN 'realizado' ELSE 'agendado' END status,e.observacoes_veterinario notes,e.diagnostico diagnosis,e.resultado result,v.nome vet,c.nome clinicName,e.motivo reason,e.detalhes_complementares detailsJson FROM encaminhamentos_atendimento e LEFT JOIN veterinarios v ON v.id_veterinario=e.id_veterinario JOIN clinicas c ON c.id_clinica=e.id_clinica WHERE e.id_animal=? AND e.situacao IN ('autorizado','realizado') ORDER BY e.data_solicitada,e.criado_em`,[idAnimal]);
 return Promise.all(rows.map(async r=>{const [anexos]=await db.execute('SELECT nome_arquivo name,tipo_arquivo mime,conteudo_arquivo dataUrl FROM anexos_atendimentos WHERE id_atendimento=? ORDER BY criado_em',[r.id]);const details=parsed(r.detailsJson)||{};delete r.detailsJson;return {...details,...r,encaminhamento:true,attachments:anexos};}));
};

const montarFichaAnimal = async(db,linha)=>({
 ...linha,data:{...parsed(linha.data),vetIds:(await sql(db,'SELECT id_veterinario FROM solicitacoes_veterinarios WHERE id_animal=? AND situacao="aceita"',[linha.id])).map(v=>v.id_veterinario),events:[...(await carregarRegistrosSaude(db,linha.id)),...(await carregarAtendimentosTutor(db,linha.id))]},
 ownership_history:parsed(linha.ownership_history)
});


const limiteTutoria=2;
const listarPetsVisiveis=async(db,tutorId)=>sql(db,
 'SELECT DISTINCT a.* FROM animais a LEFT JOIN compartilhamentos_animais c ON c.id_animal=a.id_animal AND c.id_corresponsavel=? AND c.situacao="aceita" WHERE a.id_tutor=? OR c.id_corresponsavel=? ORDER BY a.criado_em',
 [tutorId,tutorId,tutorId]);
const contarPetsVisiveis=async(db,tutorId)=>{
 const [linha]=await sql(db,'SELECT COUNT(DISTINCT a.id_animal) total FROM animais a LEFT JOIN compartilhamentos_animais c ON c.id_animal=a.id_animal AND c.id_corresponsavel=? AND c.situacao="aceita" WHERE a.id_tutor=? OR c.id_corresponsavel=?',[tutorId,tutorId,tutorId]);
 return Number(linha.total);
};
app.get('/api/pets',auth,role('tutor'),async(req,res,next)=>{try{
 const rows=await listarPetsVisiveis(pool,req.user.id);
 res.json(await Promise.all(rows.map(async r=>({...await montarFichaAnimal(pool,r),shared:r.owner_id!==req.user.id}))));
}catch(e){next(e);}});
app.put('/api/pets',auth,role('tutor'),async(req,res,next)=>{try{
 const pets=req.body?.pets;
 if(!Array.isArray(pets))fail(400,'Envie uma lista válida de animais.');
 if(pets.length>2)fail(400,'O plano gratuito permite 2 pets.');
 if(pets.some(p=>!p||typeof p!=='object'||Array.isArray(p)))fail(400,'Dados do pet inválidos.');
 if(new Set(pets.map(p=>p.id)).size!==pets.length)fail(400,'Não é permitido repetir o mesmo animal.');
 if(pets.some(p=>!p.id||!/^[0-9a-f-]{36}$/i.test(p.id)||!String(p.name||'').trim()||!Array.isArray(p.events)))fail(400,'Dados do pet inválidos.');
 for(const pet of pets){
  if(!['dog','cat','other'].includes(pet.species)||pet.species==='other'&&!String(pet.speciesOther||'').trim())
   fail(400,'Informe uma espécie válida e especifique quando selecionar Outro.');
  if(new Set(pet.events.map(evento=>evento?.id)).size!==pet.events.length)
   fail(400,'Existem registros médicos com identificadores repetidos.');
  const erroAnimal=validarDatasAnimal(pet);
  if(erroAnimal)fail(400,erroAnimal);
  if(pet.weight!==undefined&&pet.weight!==null&&String(pet.weight).trim()!==''){
   const peso=Number(pet.weight);
   if(!Number.isFinite(peso)||peso<=0||peso>99999.99)fail(400,'O peso do animal deve ser maior que zero.');
  }
  for(const registro of pet.events){
   if(!registro||!['agendado','realizado'].includes(registro.status||'agendado'))
    fail(400,'Situação de registro de saúde inválida.');
   const erroRegistro=validarDatasRegistro(registro,pet.birthDate);
   if(erroRegistro)fail(400,erroRegistro);
  }
 }

 await tx(async db=>{
  await sql(db,'SELECT id_conta FROM contas WHERE id_conta=? FOR UPDATE',[req.user.id]);
  const rows=await sql(db,'SELECT id_animal FROM animais WHERE id_tutor=? FOR UPDATE',[req.user.id]);
  const visiveis=await listarPetsVisiveis(db,req.user.id);
  const autorizados=new Map(visiveis.map(p=>[p.id,p]));
  const novos=pets.filter(p=>!autorizados.has(p.id));
  if(visiveis.length+novos.length>limiteTutoria)fail(409,'Seu plano gratuito permite 2 pets entre próprios e compartilhados.');
  for(const p of pets){
   const atual=autorizados.get(p.id);
   if(atual&&atual.owner_id!==req.user.id){
    const fichaAtual=parsed(atual.data);
    const {events,shared,ownershipHistory,vetIds,vetId,...informacoesRecebidas}=p;
    if(!isDeepStrictEqual(informacoesRecebidas,fichaAtual))
     fail(403,'Somente o tutor principal pode editar os dados básicos do pet.');
    await gravarRegistrosSaude(db,p.id,events);
    continue;
   }
   const [existing]=await sql(db,'SELECT id_tutor FROM animais WHERE id_animal=? FOR UPDATE',[p.id]);
   if(existing&&existing.owner_id!==req.user.id)fail(409,'Pet pertence a outro tutor.');
 // Os eventos são armazenados na entidade registros_saude, não duplicados no JSON do animal.
 const {events,shared,ownershipHistory,vetIds,vetId,...ficha}=p;
 if(existing)await sql(db,'UPDATE animais SET ficha_completa=?,nome_animal=?,especie_animal=?,especie_detalhada=?,raca=?,data_nascimento=?,data_adocao=?,peso_kg=?,cor=? WHERE id_animal=?',[JSON.stringify(ficha),p.name,p.species,p.speciesOther||null,p.breed||null,p.birthDate||null,p.adoptionDate||null,p.weight?Number(p.weight):null,p.color||null,p.id]);
 else await sql(db,'INSERT INTO animais(id_animal,id_tutor,nome_animal,especie_animal,especie_detalhada,raca,data_nascimento,data_adocao,peso_kg,cor,ficha_completa,historico_titularidade) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',[p.id,req.user.id,p.name,p.species,p.speciesOther||null,p.breed||null,p.birthDate||null,p.adoptionDate||null,p.weight?Number(p.weight):null,p.color||null,JSON.stringify(ficha),'[]']);
 await gravarRegistrosSaude(db,p.id,events);
  }
  const ids=new Set(pets.map(p=>p.id));
  for(const old of rows)if(!ids.has(old.id)){
   const [share]=await sql(db,'SELECT COUNT(*) total FROM compartilhamentos_animais WHERE id_animal=? AND situacao="aceita"',[old.id]);
   if(Number(share.total)>0)fail(409,'Encerre os compartilhamentos antes de excluir um pet.');
   const [historico]=await sql(db,`SELECT (SELECT COUNT(*) FROM registros_saude WHERE id_animal=? AND situacao='realizado')+(SELECT COUNT(*) FROM encaminhamentos_atendimento WHERE id_animal=? AND situacao='realizado') total`,[old.id,old.id]);
   if(Number(historico.total)>0)fail(409,'Não é possível excluir um pet com histórico realizado.');
   await sql(db,'DELETE FROM animais WHERE id_animal=? AND id_tutor=?',[old.id,req.user.id]);
  }
 });
 res.json({ok:true});
}catch(e){next(e);}});

const compartilharRetorno='SELECT c.id_compartilhamento id,c.id_animal pet_id,c.id_tutor_principal owner_id,c.id_corresponsavel recipient_id,c.situacao status,c.troca_principal status_promocao,a.nome_animal pet_name,principal.email owner_email,convidado.email recipient_email FROM compartilhamentos_animais c JOIN animais a ON a.id_animal=c.id_animal JOIN contas principal ON principal.id_conta=c.id_tutor_principal JOIN contas convidado ON convidado.id_conta=c.id_corresponsavel';
app.get('/api/shares',auth,role('tutor'),async(req,res,next)=>{try{
 res.json(await sql(pool,compartilharRetorno+' WHERE c.id_tutor_principal=? OR c.id_corresponsavel=? ORDER BY c.criado_em DESC',[req.user.id,req.user.id]));
}catch(e){next(e);}});
app.post('/api/shares',auth,role('tutor'),async(req,res,next)=>{try{
 const {petId,email}=req.body||{};
 const id=await tx(async db=>{
  const [pet]=await sql(db,'SELECT id_tutor,nome_animal FROM animais WHERE id_animal=? FOR UPDATE',[petId]);
  if(!pet||pet.owner_id!==req.user.id)fail(403,'Somente o tutor principal pode compartilhar este pet.');
  const [recipient]=await sql(db,"SELECT id_conta,email FROM contas WHERE email=? AND tipo_conta='tutor'",[mail(email)]);
  if(!recipient)fail(404,'Tutor não encontrado. Peça para ele entrar na conta confirmada.');
  if(recipient.id===req.user.id)fail(400,'Você já é o tutor principal.');
  const [duplicate]=await sql(db,'SELECT id_compartilhamento,situacao FROM compartilhamentos_animais WHERE id_animal=? AND id_corresponsavel=?',[petId,recipient.id]);
  if(duplicate)fail(409,'Já existe compartilhamento ou convite para este tutor.');
  const [total]=await sql(db,'SELECT COUNT(*) total FROM compartilhamentos_animais WHERE id_animal=? AND situacao IN ("pendente","aceita")',[petId]);
  if(Number(total.total)>=3)fail(409,'O pet pode ter até três corresponsáveis.');
  const shareId=randomUUID();
  await sql(db,'INSERT INTO compartilhamentos_animais(id_compartilhamento,id_animal,id_tutor_principal,id_corresponsavel) VALUES(?,?,?,?)',[shareId,petId,req.user.id,recipient.id]);
  return shareId;
 });
 res.status(201).json({id});
}catch(e){next(e);}});
app.post('/api/shares/:id/respond',auth,role('tutor'),async(req,res,next)=>{try{
 await tx(async db=>{
  await sql(db,'SELECT id_conta FROM contas WHERE id_conta=? FOR UPDATE',[req.user.id]);
  const [share]=await sql(db,'SELECT * FROM compartilhamentos_animais WHERE id_compartilhamento=? FOR UPDATE',[req.params.id]);
  if(!share||share.id_corresponsavel!==req.user.id||share.situacao!=='pendente')fail(403,'Convite indisponível.');
  const action=req.body?.action;
  if(!['accept','reject'].includes(action))fail(400,'Resposta inválida.');
  if(action==='accept'&&await contarPetsVisiveis(db,req.user.id)>=limiteTutoria)fail(409,'Seu plano gratuito permite 2 pets entre próprios e compartilhados.');
  await sql(db,'UPDATE compartilhamentos_animais SET situacao=? WHERE id_compartilhamento=?',[action==='accept'?'aceita':'recusada',share.id_compartilhamento]);
 });
 res.json({ok:true});
}catch(e){next(e);}});
app.delete('/api/shares/:id',auth,role('tutor'),async(req,res,next)=>{try{
 await tx(async db=>{
  const [share]=await sql(db,'SELECT * FROM compartilhamentos_animais WHERE id_compartilhamento=? FOR UPDATE',[req.params.id]);
  if(!share||![share.id_tutor_principal,share.id_corresponsavel].includes(req.user.id))fail(403,'Compartilhamento não encontrado.');
  await sql(db,'DELETE FROM compartilhamentos_animais WHERE id_compartilhamento=?',[share.id_compartilhamento]);
 });
 res.json({ok:true});
}catch(e){next(e);}});
app.post('/api/shares/:id/promote',auth,role('tutor'),async(req,res,next)=>{try{
 const [share]=await sql(pool,'SELECT * FROM compartilhamentos_animais WHERE id_compartilhamento=?',[req.params.id]);
 if(!share||share.id_tutor_principal!==req.user.id||share.situacao!=='aceita')fail(403,'Somente o tutor principal pode solicitar a mudança.');
 await sql(pool,'UPDATE compartilhamentos_animais SET troca_principal="pendente" WHERE id_compartilhamento=?',[share.id_compartilhamento]);
 res.json({ok:true});
}catch(e){next(e);}});
app.post('/api/shares/:id/promote/respond',auth,role('tutor'),async(req,res,next)=>{try{
 await tx(async db=>{
  const [share]=await sql(db,'SELECT * FROM compartilhamentos_animais WHERE id_compartilhamento=? FOR UPDATE',[req.params.id]);
  if(!share||share.id_corresponsavel!==req.user.id||share.troca_principal!=='pendente'||share.situacao!=='aceita')fail(403,'Solicitação indisponível.');
  if(req.body?.action==='reject'){
   await sql(db,'UPDATE compartilhamentos_animais SET troca_principal=NULL WHERE id_compartilhamento=?',[share.id_compartilhamento]);
   return;
  }
  if(req.body?.action!=='accept')fail(400,'Resposta inválida.');
  const [pet]=await sql(db,'SELECT * FROM animais WHERE id_animal=? FOR UPDATE',[share.id_animal]);
  if(!pet||pet.owner_id!==share.id_tutor_principal)fail(409,'Tutor principal foi alterado.');
  const history=parsed(pet.ownership_history)||[];
  history.push({from:share.id_tutor_principal,to:share.id_corresponsavel,at:new Date().toISOString()});
  await sql(db,'UPDATE animais SET id_tutor=?,historico_titularidade=? WHERE id_animal=?',[share.id_corresponsavel,JSON.stringify(history),pet.id]);
  // O consentimento do tutor anterior não autoriza acesso após transferência de titularidade.
  await sql(db,'DELETE FROM solicitacoes_veterinarios WHERE id_animal=?',[pet.id]);
  await sql(db,`UPDATE encaminhamentos_atendimento SET id_tutor=?,id_veterinario=NULL,id_solicitacao=NULL,situacao='solicitado' WHERE id_animal=? AND situacao IN ('solicitado','encaminhado','aguardando_autorizacao','autorizado')`,[share.id_corresponsavel,pet.id]);
  await sql(db,'UPDATE compartilhamentos_animais SET id_tutor_principal=? WHERE id_animal=?',[share.id_corresponsavel,pet.id]);
  await sql(db,'UPDATE compartilhamentos_animais SET id_corresponsavel=?,troca_principal=NULL WHERE id_compartilhamento=?',[share.id_tutor_principal,share.id_compartilhamento]);
 });
 res.json({ok:true});
}catch(e){next(e);}});
app.put('/api/clinic/photo',auth,role('clinic'),async(req,res,next)=>{try{const photo=req.body?.photo;if(typeof photo!=='string'||photo.length>3*1024*1024||photo&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo))fail(400,'Foto inválida.');await sql(pool,'UPDATE clinicas SET foto=? WHERE id_conta_responsavel=?',[photo||null,req.user.id]);res.json({photo:photo||''});}catch(e){next(e);}});
app.get('/api/clinic/me',auth,role('clinic'),async(req,res,next)=>{try{const [clinic]=await sql(pool,'SELECT * FROM clinicas WHERE id_conta_responsavel=?',[req.user.id]);res.json(clinic||null);}catch(e){next(e);}});
app.get('/api/vet/me',auth,role('vet'),async(req,res,next)=>{try{const [vet]=await sql(pool,'SELECT v.*,c.nome AS clinic_name,c.cidade AS clinic_city FROM veterinarios v JOIN clinicas c ON c.id_clinica=v.id_clinica WHERE v.id_conta=?',[req.user.id]);res.json(vet||null);}catch(e){next(e);}});
app.get('/api/directory',auth,async(req,res,next)=>{try{const clinics=await sql(pool,'SELECT id_clinica,nome,cidade FROM clinicas ORDER BY nome');const vets=await sql(pool,'SELECT id_veterinario,id_clinica,nome,crmv,especialidades,biografia,foto FROM veterinarios ORDER BY nome');res.json(clinics.map(c=>({...c,vets:vets.filter(v=>v.clinic_id===c.id)})));}catch(e){next(e);}});
app.get('/api/clinic/team',auth,role('clinic'),async(req,res,next)=>{try{const [clinic]=await sql(pool,'SELECT id_clinica FROM clinicas WHERE id_conta_responsavel=?',[req.user.id]);if(!clinic)fail(404,'Clínica não encontrada.');res.json(await sql(pool,'SELECT * FROM veterinarios WHERE id_clinica=? ORDER BY criado_em',[clinic.id]));}catch(e){next(e);}});
app.post('/api/clinic/vets',auth,role('clinic'),async(req,res,next)=>{
 try {
  const v=req.body;
  if(!v.name?.trim()||!v.crmv?.trim()||!v.specialties?.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail(v.email))||String(v.password||'').length<8)fail(400,'Informe nome, CRMV, especialidades, email e senha com ao menos 8 caracteres.');
  if(!adminClient)fail(503,'Configure SUPABASE_SERVICE_ROLE_KEY apenas no backend para cadastrar veterinários.');
  const [clinic]=await sql(pool,'SELECT id_clinica FROM clinicas WHERE id_conta_responsavel=?',[req.user.id]);
  if(!clinic)fail(403,'Clínica não autorizada.');
  const email=mail(v.email);
  const {data:created,error:createError}=await adminClient.auth.admin.createUser({
   email,password:String(v.password),email_confirm:true,
   app_metadata:{account_kind:'vet'},
   user_metadata:{name:v.name.trim()}
  });
  if(createError||!created?.user)fail(400,createError?.message||'Não foi possível cadastrar o acesso do veterinário.');
  try {
   const result=await tx(async db=>{
    const id=randomUUID(),userId=created.user.id;
    await sql(db,'INSERT INTO contas(id_conta,email,tipo_conta,nome) VALUES(?,?,?,?)',[userId,email,'veterinario',v.name.trim()]);
    await sql(db,'INSERT INTO veterinarios(id_veterinario,id_clinica,id_conta,nome,crmv,especialidades,biografia,foto,email) VALUES(?,?,?,?,?,?,?,?,?)',[id,clinic.id,userId,v.name.trim(),v.crmv.trim().toUpperCase(),v.specialties.trim(),v.bio||'',v.photo||'',email]);
    return {id,clinic_id:clinic.id,user_id:userId,name:v.name.trim(),crmv:v.crmv.trim().toUpperCase(),specialties:v.specialties.trim(),bio:v.bio||'',photo:v.photo||'',email};
   });
   res.status(201).json(result);
  }catch(e){
   try{await adminClient.auth.admin.deleteUser(created.user.id);}catch(cleanupError){console.error('Falha ao reverter a criação da conta veterinária:',cleanupError);}
   throw e;
  }
 }catch(e){next(e);}
});
app.put('/api/clinic/vets/:id',auth,role('clinic'),async(req,res,next)=>{try{
 const v=req.body;if(!v.name?.trim()||!v.crmv?.trim()||!v.specialties?.trim())fail(400,'Informe os dados do veterinário.');
 const [clinic]=await sql(pool,'SELECT id_clinica FROM clinicas WHERE id_conta_responsavel=?',[req.user.id]);if(!clinic)fail(403,'Clínica não encontrada.');
 const result=await sql(pool,'UPDATE veterinarios SET nome=?,crmv=?,especialidades=?,biografia=?,foto=? WHERE id_veterinario=? AND id_clinica=?',[v.name.trim(),v.crmv.trim().toUpperCase(),v.specialties.trim(),v.bio||'',v.photo||'',req.params.id,clinic.id]);
 if(!result.affectedRows)fail(404,'Veterinário não encontrado.');const [record]=await sql(pool,'SELECT * FROM veterinarios WHERE id_veterinario=?',[req.params.id]);res.json(record);
}catch(e){next(e);}});
app.delete('/api/clinic/vets/:id',auth,role('clinic'),async(req,res,next)=>{try{
 if(!adminClient)fail(503,'Configure a chave administrativa do Supabase no backend.');
 await tx(async db=>{
  const [clinic]=await sql(db,'SELECT id_clinica FROM clinicas WHERE id_conta_responsavel=? FOR UPDATE',[req.user.id]);
  if(!clinic)fail(403,'Clínica não autorizada.');
  const [vet]=await sql(db,'SELECT id_veterinario,id_conta,nome FROM veterinarios WHERE id_veterinario=? AND id_clinica=? FOR UPDATE',[req.params.id,clinic.id]);
  if(!vet)fail(404,'Veterinário não encontrado na sua clínica.');
  if(req.body?.confirmName!==vet.name)fail(400,'Digite o nome completo do veterinário para confirmar.');
   const {data:verified,error:verifyError}=await authClient.auth.signInWithPassword({email:req.user.email,password:String(req.body?.clinicPassword||'')});
   if(verifyError||verified?.user?.id!==req.user.id)fail(403,'Senha da clínica incorreta.');
  // Devolve à fila da clínica os atendimentos ainda não concluídos antes de remover o profissional.
  await sql(db,`UPDATE encaminhamentos_atendimento SET id_veterinario=NULL,id_solicitacao=NULL,situacao='solicitado' WHERE id_veterinario=? AND situacao IN ('encaminhado','aguardando_autorizacao','autorizado')`,[vet.id]);
  if(vet.user_id){
   const {error}=await adminClient.auth.admin.deleteUser(vet.user_id);
   if(error)fail(503,'Não foi possível excluir o acesso do veterinário no Supabase.');
  }
  
  await sql(db,'DELETE FROM veterinarios WHERE id_veterinario=? AND id_clinica=?',[vet.id,clinic.id]);
  if(vet.user_id)await sql(db,'DELETE FROM contas WHERE id_conta=? AND tipo_conta=\"veterinario\"',[vet.user_id]);
 });
 res.json({ok:true});
}catch(e){next(e);}});


// Fluxo de agendamento e encaminhamento do tutor para a clínica.
app.post('/api/appointments',auth,role('tutor'),async(req,res,next)=>{try{
 const {petId,clinicId,type,title,date,reason}=req.body||{};
 if(!petId||!clinicId||!['consulta','exame','vacina','tratamento'].includes(type)||!String(title||'').trim()||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(String(date||'')))fail(400,'Informe pet, clínica, tipo, título e data.');
 const [pet]=await sql(pool,'SELECT id_animal,data_nascimento FROM animais WHERE id_animal=? AND id_tutor=?',[petId,req.user.id]);if(!pet)fail(403,'Você só pode solicitar atendimentos para pets sob sua tutoria principal.');
 const erroData=validarDatasRegistro({...req.body?.details,date,status:'agendado'},pet.data_nascimento);if(erroData)fail(400,erroData);
 const [clinic]=await sql(pool,'SELECT id_clinica FROM clinicas WHERE id_clinica=?',[clinicId]);if(!clinic)fail(404,'Clínica não encontrada.');
 const anexos=Array.isArray(req.body?.attachments)?req.body.attachments:[];
 if(anexos.length>3)fail(400,'Anexe no máximo 3 arquivos por solicitação.');
 for(const arquivo of anexos){
  const mime=String(arquivo?.mime||'');
  const prefixo=mime==='application/pdf'?'data:application/pdf;base64,':mime==='image/jpeg'?'data:image/jpeg;base64,':mime==='image/png'?'data:image/png;base64,':mime==='image/webp'?'data:image/webp;base64,':'';
  if(!prefixo||typeof arquivo.dataUrl!=='string'||arquivo.dataUrl.length>7*1024*1024||!arquivo.dataUrl.startsWith(prefixo)||!/^data:[^;]+;base64,[A-Za-z0-9+/]+={0,2}$/.test(arquivo.dataUrl))fail(400,'Anexo inválido. Envie PDF ou imagem JPG, PNG ou WebP de até 5 MB.');
 }
 const id=randomUUID();
 await tx(async db=>{
  const details=req.body?.details&&typeof req.body.details==='object'&&!Array.isArray(req.body.details)?req.body.details:{};
  delete details.confirmadoPeloTutor;
  const detailsJson=JSON.stringify(details);if(detailsJson.length>20000)fail(400,'Os detalhes do atendimento excedem o limite permitido.');
  await sql(db,'INSERT INTO encaminhamentos_atendimento(id_atendimento,id_animal,id_tutor,id_clinica,tipo_atendimento,titulo,data_solicitada,motivo,detalhes_complementares) VALUES(?,?,?,?,?,?,?,?,?)',[id,petId,req.user.id,clinicId,type,String(title).trim().slice(0,200),date,String(reason||'').slice(0,4000),detailsJson]);
  for(const arquivo of anexos)await sql(db,'INSERT INTO anexos_atendimentos(id_anexo,id_atendimento,nome_arquivo,tipo_arquivo,conteudo_arquivo) VALUES(?,?,?,?,?)',[randomUUID(),id,String(arquivo.name||'Anexo').slice(0,255),arquivo.mime,arquivo.dataUrl]);
 });
 res.status(201).json({id,status:'solicitado'});
}catch(e){next(e);}});
app.get('/api/pet/appointments/pending',auth,role('tutor'),async(req,res,next)=>{try{
 res.json(await sql(pool,`SELECT e.id_atendimento id,e.id_animal petId,e.tipo_atendimento type,e.titulo title,e.data_solicitada date,e.situacao status,c.nome clinicName FROM encaminhamentos_atendimento e JOIN animais a ON a.id_animal=e.id_animal JOIN clinicas c ON c.id_clinica=e.id_clinica WHERE a.id_tutor=? AND e.situacao IN ('solicitado','encaminhado','aguardando_autorizacao','recusado') ORDER BY e.data_solicitada`,[req.user.id]));
}catch(e){next(e);}});
app.get('/api/clinic/appointments',auth,role('clinic'),async(req,res,next)=>{try{
 const [clinic]=await sql(pool,'SELECT id_clinica FROM clinicas WHERE id_conta_responsavel=?',[req.user.id]);if(!clinic)fail(404,'Clínica não encontrada.');
 res.json(await sql(pool,`SELECT e.id_atendimento id,e.id_animal petId,e.tipo_atendimento type,e.titulo title,e.data_solicitada date,e.situacao status,e.motivo reason,a.nome_animal petName,t.email tutorEmail,e.id_veterinario vetId,v.nome vetName FROM encaminhamentos_atendimento e JOIN animais a ON a.id_animal=e.id_animal JOIN contas t ON t.id_conta=e.id_tutor LEFT JOIN veterinarios v ON v.id_veterinario=e.id_veterinario WHERE e.id_clinica=? ORDER BY e.criado_em DESC`,[clinic.id]));
}catch(e){next(e);}});
app.post('/api/clinic/appointments/:id/assign',auth,role('clinic'),async(req,res,next)=>{try{
 const [clinic]=await sql(pool,'SELECT id_clinica FROM clinicas WHERE id_conta_responsavel=?',[req.user.id]);if(!clinic)fail(404,'Clínica não encontrada.');
 await tx(async db=>{
  const [item]=await sql(db,'SELECT * FROM encaminhamentos_atendimento WHERE id_atendimento=? AND id_clinica=? FOR UPDATE',[req.params.id,clinic.id]);if(!item||!['solicitado','encaminhado'].includes(item.situacao))fail(404,'Solicitação indisponível.');
  const [vet]=await sql(db,'SELECT id_veterinario FROM veterinarios WHERE id_veterinario=? AND id_clinica=?',[req.body?.vetId,clinic.id]);if(!vet)fail(400,'Selecione um veterinário desta clínica.');
  const [old]=await sql(db,'SELECT id_solicitacao,situacao,id_tutor_destinatario FROM solicitacoes_veterinarios WHERE id_animal=? AND id_veterinario=? FOR UPDATE',[item.id_animal,vet.id]);
  const requestId=old?.id_solicitacao||randomUUID();
  const jaAutorizado=old?.situacao==='aceita'&&old.id_tutor_destinatario===item.id_tutor;
  if(old&&!jaAutorizado)await sql(db,'UPDATE solicitacoes_veterinarios SET id_tutor_destinatario=?,situacao="pendente" WHERE id_solicitacao=?',[item.id_tutor,requestId]);
  else if(!old)await sql(db,'INSERT INTO solicitacoes_veterinarios(id_solicitacao,id_animal,id_tutor_destinatario,id_veterinario,situacao) VALUES(?,?,?,?, "pendente")',[requestId,item.id_animal,item.id_tutor,vet.id]);
  await sql(db,'UPDATE encaminhamentos_atendimento SET id_veterinario=?,id_solicitacao=?,situacao=? WHERE id_atendimento=?',[vet.id,requestId,jaAutorizado?'autorizado':'aguardando_autorizacao',item.id_atendimento]);
 });
 res.json({ok:true});
}catch(e){next(e);}});
// O tutor principal pode confirmar a realização sem alterar o prontuário clínico.
// Cancelamento definitivo de um agendamento, sem excluir o prontuário ou a autorização.
app.delete('/api/pet/appointments/:id',auth,role('tutor'),async(req,res,next)=>{try{
 await tx(async db=>{
  const [item]=await sql(db,`SELECT e.id_atendimento,e.situacao FROM encaminhamentos_atendimento e JOIN animais a ON a.id_animal=e.id_animal WHERE e.id_atendimento=? AND a.id_tutor=? FOR UPDATE`,[req.params.id,req.user.id]);
  if(!item)fail(404,'Atendimento não encontrado.');
  if(!['solicitado','encaminhado','aguardando_autorizacao','autorizado'].includes(item.situacao))fail(409,'Somente atendimentos não realizados podem ser excluídos.');
  await sql(db,'DELETE FROM encaminhamentos_atendimento WHERE id_atendimento=?',[item.id_atendimento]);
 });
 res.json({ok:true});
}catch(e){next(e);}});
app.post('/api/pet/appointments/:id/complete',auth,role('tutor'),async(req,res,next)=>{try{
 await tx(async db=>{
  const [item]=await sql(db,`SELECT e.id_atendimento,e.situacao,e.data_solicitada,a.data_nascimento,e.detalhes_complementares FROM encaminhamentos_atendimento e JOIN animais a ON a.id_animal=e.id_animal WHERE e.id_atendimento=? AND a.id_tutor=? FOR UPDATE`,[req.params.id,req.user.id]);
  if(!item)fail(404,'Atendimento não encontrado.');
  if(item.situacao!=='autorizado')fail(409,'Somente atendimentos agendados podem ser marcados como realizados.');
  const erro=validarDatasRegistro({date:item.data_solicitada,status:'realizado'},item.data_nascimento);
  if(erro)fail(400,erro);
  const details={...(parsed(item.detalhes_complementares)||{}),confirmadoPeloTutor:true};
  await sql(db,'UPDATE encaminhamentos_atendimento SET situacao="realizado",detalhes_complementares=? WHERE id_atendimento=?',[JSON.stringify(details),item.id_atendimento]);
 });
 res.json({ok:true});
}catch(e){next(e);}});
app.get('/api/vet/appointments',auth,role('vet'),async(req,res,next)=>{try{
 const [vet]=await sql(pool,'SELECT id_veterinario FROM veterinarios WHERE id_conta=?',[req.user.id]);if(!vet)fail(403,'Veterinário não encontrado.');
 const rows=await sql(pool,`SELECT e.id_atendimento id,e.tipo_atendimento type,e.titulo title,e.data_solicitada date,e.situacao status,CASE WHEN s.situacao='aceita' THEN e.motivo ELSE NULL END reason,CASE WHEN s.situacao='aceita' THEN e.observacoes_veterinario ELSE NULL END observations,CASE WHEN s.situacao='aceita' THEN e.diagnostico ELSE NULL END diagnosis,CASE WHEN s.situacao='aceita' THEN e.resultado ELSE NULL END result,CASE WHEN s.situacao='aceita' THEN e.detalhes_complementares ELSE NULL END detailsJson,CASE WHEN s.situacao='aceita' THEN a.nome_animal ELSE 'Pet aguardando autorização' END petName,CASE WHEN s.situacao='aceita' THEN t.email ELSE NULL END tutorEmail,s.situacao permission FROM encaminhamentos_atendimento e JOIN animais a ON a.id_animal=e.id_animal JOIN contas t ON t.id_conta=e.id_tutor LEFT JOIN solicitacoes_veterinarios s ON s.id_solicitacao=e.id_solicitacao WHERE e.id_veterinario=? AND s.id_solicitacao IS NOT NULL ORDER BY e.data_solicitada DESC`,[vet.id]);
 res.json(await Promise.all(rows.map(async item=>{if(item.permission!=='aceita')return {...item,details:{},attachments:[]};const [anexos]=await pool.execute('SELECT nome_arquivo name,tipo_arquivo mime,conteudo_arquivo dataUrl FROM anexos_atendimentos WHERE id_atendimento=? ORDER BY criado_em',[item.id]);const details=parsed(item.detailsJson)||{};delete item.detailsJson;return {...details,...item,details,attachments:anexos};})));
}catch(e){next(e);}});
app.post('/api/vet/appointments/:id/observations',auth,role('vet'),async(req,res,next)=>{try{
 const [vet]=await sql(pool,'SELECT id_veterinario FROM veterinarios WHERE id_conta=?',[req.user.id]);if(!vet)fail(403,'Veterinário não encontrado.');
 const [atendimento]=await sql(pool,'SELECT data_solicitada FROM encaminhamentos_atendimento WHERE id_atendimento=? AND id_veterinario=?',[req.params.id,vet.id]);
 if(!atendimento)fail(403,'Atendimento não atribuído a você.');
 const erroData=validarDatasRegistro({date:atendimento.data_solicitada,status:'realizado'});if(erroData)fail(400,erroData);
 const observations=String(req.body?.observations||'').trim(),diagnosis=String(req.body?.diagnosis||'').trim(),result=String(req.body?.result||'').trim();if(!observations&&!diagnosis&&!result)fail(400,'Preencha observações, diagnóstico ou resultado.');
 const updated=await sql(pool,'UPDATE encaminhamentos_atendimento SET observacoes_veterinario=?,diagnostico=?,resultado=?,situacao="realizado",detalhes_complementares=JSON_REMOVE(COALESCE(detalhes_complementares,JSON_OBJECT()),\'$.confirmadoPeloTutor\') WHERE id_atendimento=? AND id_veterinario=? AND (situacao="autorizado" OR (situacao="realizado" AND JSON_EXTRACT(detalhes_complementares,\'$.confirmadoPeloTutor\')=true)) AND EXISTS(SELECT 1 FROM solicitacoes_veterinarios s WHERE s.id_solicitacao=encaminhamentos_atendimento.id_solicitacao AND s.situacao="aceita")',[observations,diagnosis,result,req.params.id,vet.id]);
 if(!updated.affectedRows)fail(403,'O tutor ainda não autorizou o acesso, o atendimento já foi concluído ou não está atribuído a você.');res.json({ok:true});
}catch(e){next(e);}});

// Pedido feito somente pelo e-mail do tutor; os pets não são enumerados para o veterinário.
app.post('/api/vet/patient-requests',auth,role('vet'),async(req,res,next)=>{try{
 const tutorEmail=mail(req.body?.tutorEmail);
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tutorEmail)||tutorEmail.length>254)fail(400,'Informe um e-mail válido do tutor.');
 const [vet]=await sql(pool,'SELECT id_veterinario FROM veterinarios WHERE id_conta=?',[req.user.id]);
 if(!vet)fail(403,'Veterinário não encontrado.');
 await tx(async db=>{
  // Bloquear a conta do tutor serializa os pedidos feitos por e-mail e evita duplicidade.
  const [tutor]=await sql(db,'SELECT id_conta FROM contas WHERE email=? AND tipo_conta="tutor" FOR UPDATE',[tutorEmail]);
  if(!tutor)fail(404,'Tutor não encontrado para o e-mail informado.');
  const [existente]=await sql(db,'SELECT id_solicitacao FROM solicitacoes_veterinarios WHERE id_tutor_destinatario=? AND id_veterinario=? AND id_animal IS NULL AND situacao="pendente"',[tutor.id,vet.id]);
  if(existente)fail(409,'Você já enviou uma solicitação pendente para este tutor.');
  await sql(db,'INSERT INTO solicitacoes_veterinarios(id_solicitacao,id_animal,id_tutor_destinatario,id_veterinario,situacao) VALUES(?,NULL,?,?,"pendente")',[randomUUID(),tutor.id,vet.id]);
 });
 res.status(201).json({ok:true});
}catch(e){next(e);}});
app.get('/api/vet/patient-requests',auth,role('vet'),async(req,res,next)=>{try{
 const [vet]=await sql(pool,'SELECT id_veterinario FROM veterinarios WHERE id_conta=?',[req.user.id]);
 if(!vet)fail(403,'Veterinário não encontrado.');
 res.json(await sql(pool,'SELECT s.id_solicitacao id,s.situacao status,CASE WHEN s.situacao="aceita" THEN a.nome_animal ELSE NULL END petName FROM solicitacoes_veterinarios s LEFT JOIN animais a ON a.id_animal=s.id_animal WHERE s.id_veterinario=? ORDER BY s.criado_em DESC',[vet.id]));
}catch(e){next(e);}});
app.get('/api/pet/vet-requests',auth,role('tutor'),async(req,res,next)=>{try{
 res.json(await sql(pool,'SELECT s.id_solicitacao id,s.situacao status,s.id_animal petId,a.nome_animal petName,v.nome vetName,c.nome clinicName FROM solicitacoes_veterinarios s LEFT JOIN animais a ON a.id_animal=s.id_animal JOIN veterinarios v ON v.id_veterinario=s.id_veterinario JOIN clinicas c ON c.id_clinica=v.id_clinica WHERE s.id_tutor_destinatario=? ORDER BY s.criado_em DESC',[req.user.id]));
}catch(e){next(e);}});
app.post('/api/pet/vet-requests/:id/respond',auth,role('tutor'),async(req,res,next)=>{try{
 const action=req.body?.action;
 if(!['accept','reject'].includes(action))fail(400,'Resposta inválida.');
 await tx(async db=>{
  const [solicitacao]=await sql(db,'SELECT s.id_solicitacao,s.situacao,s.id_animal,s.id_veterinario FROM solicitacoes_veterinarios s WHERE s.id_solicitacao=? AND s.id_tutor_destinatario=? FOR UPDATE',[req.params.id,req.user.id]);
  if(!solicitacao||solicitacao.situacao!=='pendente')fail(404,'Solicitação indisponível.');
  if(action==='reject'){
   await sql(db,'UPDATE solicitacoes_veterinarios SET situacao="recusada" WHERE id_solicitacao=?',[solicitacao.id_solicitacao]);
   await sql(db,'UPDATE encaminhamentos_atendimento SET situacao="recusado" WHERE id_solicitacao=? AND situacao="aguardando_autorizacao"',[solicitacao.id_solicitacao]);
   return;
  }
  const petId=solicitacao.id_animal||String(req.body?.petId||'');
  if(!petId)fail(400,'Selecione um pet para autorizar o acesso.');
  const [pet]=await sql(db,'SELECT id_animal FROM animais WHERE id_animal=? AND id_tutor=?',[petId,req.user.id]);
  if(!pet)fail(403,'Você só pode autorizar acesso a um pet sob sua tutoria principal.');
  // A chave UNIQUE (id_animal,id_veterinario) já impede dois acessos ao mesmo pet.
  // Evita uma consulta de duplicidade vulnerável a corrida entre aprovações.
  await sql(db,'UPDATE solicitacoes_veterinarios SET id_animal=?,situacao="aceita" WHERE id_solicitacao=?',[petId,solicitacao.id_solicitacao]);
  await sql(db,'UPDATE encaminhamentos_atendimento SET situacao="autorizado" WHERE id_solicitacao=? AND situacao="aguardando_autorizacao"',[solicitacao.id_solicitacao]);
 });
 res.json({ok:true});
}catch(e){next(e);}});

// Revogação por pet e veterinário: preserva o prontuário e devolve os atendimentos ativos à clínica.
app.post('/api/pet/vet-requests/:id/revoke',auth,role('tutor'),async(req,res,next)=>{try{
 await tx(async db=>{
  const [item]=await sql(db,'SELECT s.id_solicitacao,s.situacao FROM solicitacoes_veterinarios s JOIN animais a ON a.id_animal=s.id_animal WHERE s.id_solicitacao=? AND a.id_tutor=? AND s.id_tutor_destinatario=? FOR UPDATE',[req.params.id,req.user.id,req.user.id]);
  if(!item)fail(404,'Autorização não encontrada.');
  if(item.situacao!=='aceita')fail(409,'Esta autorização não está ativa.');
  await sql(db,"UPDATE encaminhamentos_atendimento SET situacao='solicitado',id_veterinario=NULL,id_solicitacao=NULL WHERE id_solicitacao=? AND situacao IN ('autorizado','aguardando_autorizacao','encaminhado')",[item.id_solicitacao]);
  await sql(db,'DELETE FROM solicitacoes_veterinarios WHERE id_solicitacao=?',[item.id_solicitacao]);
 });
 res.json({ok:true});
}catch(e){next(e);}});

app.get('/api/clinic/patients',auth,role('clinic'),async(req,res,next)=>{try{
 const [clinic]=await sql(pool,'SELECT id_clinica FROM clinicas WHERE id_conta_responsavel=?',[req.user.id]);
 if(!clinic)fail(404,'Clínica não encontrada.');
 res.json(await sql(pool,'SELECT v.nome vetName,a.nome_animal petName,a.especie_animal species,a.especie_detalhada speciesOther,s.id_animal petId FROM solicitacoes_veterinarios s JOIN veterinarios v ON v.id_veterinario=s.id_veterinario JOIN animais a ON a.id_animal=s.id_animal WHERE v.id_clinica=? AND s.situacao="aceita" ORDER BY v.nome,a.nome_animal',[clinic.id]));
}catch(e){next(e);}});

app.get('/api/vet/patients',auth,role('vet'),async(req,res,next)=>{try{
 const [vet]=await sql(pool,'SELECT id_veterinario,id_clinica FROM veterinarios WHERE id_conta=?',[req.user.id]);if(!vet)fail(403,'Veterinário não encontrado.');
 const rows=await sql(pool,'SELECT p.id_animal,p.ficha_completa,a.email AS tutorEmail FROM animais p JOIN contas a ON a.id_conta=p.id_tutor JOIN solicitacoes_veterinarios s ON s.id_animal=p.id_animal WHERE s.id_veterinario=? AND s.situacao="aceita"',[vet.id]);
 res.json(await Promise.all(rows.map(async r=>({
 ...parsed(r.data),id:r.id,tutorEmail:r.tutorEmail,
 events:[...(await carregarRegistrosSaude(pool,r.id)),...(await carregarAtendimentosTutor(pool,r.id))]
}))));
}catch(e){next(e);}});

// Histórico de exames concluídos. A lista é limitada aos pets cuja autorização
// para este veterinário está aceita; registros e anexos vêm das tabelas existentes.
app.get('/api/vet/exams',auth,role('vet'),async(req,res,next)=>{try{
 const [vet]=await sql(pool,'SELECT id_veterinario FROM veterinarios WHERE id_conta=?',[req.user.id]);
 if(!vet)fail(403,'Veterinário não encontrado.');
 const pets=await sql(pool,'SELECT a.id_animal id,a.nome_animal petName FROM animais a JOIN solicitacoes_veterinarios s ON s.id_animal=a.id_animal WHERE s.id_veterinario=? AND s.situacao="aceita" ORDER BY a.nome_animal',[vet.id]);
 const exames=[];
 for(const pet of pets){
  const eventos=[...(await carregarRegistrosSaude(pool,pet.id)),...(await carregarAtendimentosTutor(pool,pet.id))];
  for(const evento of eventos){
   if(evento.type==='exame'&&evento.status==='realizado')
    exames.push({...evento,petId:pet.id,petName:pet.petName});
  }
 }
 exames.sort((a,b)=>String(b.doneAt||b.date||'').localeCompare(String(a.doneAt||a.date||'')));
 res.json(exames);
}catch(e){next(e);}});

app.delete('/api/account',auth,async(req,res,next)=>{
 try{
  if(req.user.role==='vet')fail(403,'Somente a clínica responsável pode excluir a conta de um veterinário.');
  if(mail(req.body?.confirmEmail)!==req.user.email)fail(400,'Digite o e-mail da sua conta para confirmar a exclusão.');
   const {data:verified,error:verifyError}=await authClient.auth.signInWithPassword({email:req.user.email,password:String(req.body?.password||'')});
   if(verifyError||verified?.user?.id!==req.user.id)fail(403,'Senha da conta incorreta.');
  if(!adminClient)fail(503,'Exclusão indisponível. Configure a chave administrativa do Supabase apenas no backend.');
  await tx(async db=>{
   const id=req.user.id;
   const [account]=await sql(db,'SELECT id_conta,tipo_conta FROM contas WHERE id_conta=? FOR UPDATE',[id]);
   if(!account)fail(404,'Conta não encontrada.');
   const usuariosSupabase=[];
   if(account.role==='tutor'){
    const [sharedOwned]=await sql(db,'SELECT COUNT(*) total FROM compartilhamentos_animais WHERE id_tutor_principal=? AND situacao="aceita"',[id]);
    if(Number(sharedOwned.total)>0)fail(409,'Antes de excluir sua conta, altere o tutor principal dos pets compartilhados ou encerre os compartilhamentos.');
    await sql(db,'DELETE FROM compartilhamentos_animais WHERE id_corresponsavel=? OR id_tutor_principal=?',[id,id]);
    await sql(db,'DELETE FROM animais WHERE id_tutor=?',[id]);
    // Preserva os pets de outros tutores sem manter referências à conta excluída.
    const outrosPets=await sql(db,'SELECT id_animal,historico_titularidade FROM animais WHERE JSON_SEARCH(historico_titularidade,"one",?) IS NOT NULL',[id]);
    for(const pet of outrosPets){
     const history=parsed(pet.ownership_history);
     if(!Array.isArray(history))continue;
     const limpo=history.map(item=>({...item,...(item.from===id?{from:null}:{}),...(item.to===id?{to:null}:{})}));
     await sql(db,'UPDATE animais SET historico_titularidade=? WHERE id_animal=?',[JSON.stringify(limpo),pet.id]);
    }
   }else if(account.role==='vet'){
    const [vet]=await sql(db,'SELECT id_veterinario FROM veterinarios WHERE id_conta=? FOR UPDATE',[id]);
    if(vet){
     
     await sql(db,'DELETE FROM veterinarios WHERE id_veterinario=?',[vet.id]);
    }
   }else if(account.role==='clinic'){
    const [clinic]=await sql(db,'SELECT id_clinica FROM clinicas WHERE id_conta_responsavel=? FOR UPDATE',[id]);
    if(clinic){
     const vets=await sql(db,'SELECT id_veterinario,id_conta FROM veterinarios WHERE id_clinica=? FOR UPDATE',[clinic.id]);
     await sql(db,'UPDATE animais SET ficha_completa=JSON_REMOVE(ficha_completa,"$.clinicId") WHERE JSON_UNQUOTE(JSON_EXTRACT(ficha_completa,"$.clinicId"))=?',[clinic.id]);
     for(const vet of vets){
      
     }
     await sql(db,'DELETE FROM veterinarios WHERE id_clinica=?',[clinic.id]);
     await sql(db,'DELETE FROM clinicas WHERE id_clinica=?',[clinic.id]);
     for(const vet of vets)if(vet.user_id){
      await sql(db,'DELETE FROM contas WHERE id_conta=? AND tipo_conta=\"veterinario\"',[vet.user_id]);
      usuariosSupabase.push(vet.user_id);
     }
    }
   }
   await sql(db,'DELETE FROM contas WHERE id_conta=?',[id]);
   // Exclusão administrativa feita somente pelo servidor. Uma falha reverte a transação SQL.
   usuariosSupabase.push(id);
   for(const uid of usuariosSupabase){
    const {error}=await adminClient.auth.admin.deleteUser(uid);
    if(error){console.error('Falha ao remover conta no Supabase:',error.message);fail(503,'Falha na exclusão do serviço de autenticação. Tente novamente.');}
   }
  });
  res.json({ok:true});
 }catch(e){next(e);}
});

app.use((e,req,res,next)=>{if(e.code==='ER_NET_PACKET_TOO_LARGE'||e.errno===1153)return res.status(413).json({error:'O arquivo excede o limite de transferência do MySQL. Reduza o arquivo ou peça ao administrador para verificar max_allowed_packet.'});if(e.code==='ER_DUP_ENTRY')return res.status(409).json({error:'Email, CPF, CNPJ ou CRMV já cadastrado.'});if(e.code==='ER_DATA_TOO_LONG')return res.status(400).json({error:'Campo excede o tamanho permitido.'});if(e.code==='ER_NO_REFERENCED_ROW_2')return res.status(400).json({error:'Vínculo inválido com uma conta, clínica ou veterinário. Atualize os dados e tente novamente.'});if(!e.status)console.error(e);res.status(e.status||500).json({error:e.status?e.message:'Erro interno no servidor.'});});
app.listen(Number(process.env.PORT||3001),()=>console.log('API MeuPet+ na porta '+(process.env.PORT||3001)));
