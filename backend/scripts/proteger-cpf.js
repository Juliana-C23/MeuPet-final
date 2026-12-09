// Execute com o backend desligado e após backup seguro. Reexecutável.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import {mysqlConfig} from '../src/mysql-config.ts';
import {criarProtecaoCpf} from '../src/cpf-seguro.ts';
const protecao=criarProtecaoCpf();
const db=await mysql.createConnection(mysqlConfig());
try{
 const [colunas]=await db.query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='contas'");
 const campos=new Set(colunas.map(c=>c.COLUMN_NAME));
 if(!campos.has('id_conta'))throw new Error('Tabela contas não encontrada.');
 if(!campos.has('cpf_criptografado'))await db.query('ALTER TABLE contas ADD COLUMN cpf_criptografado VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NULL');
 if(!campos.has('cpf_indice'))await db.query('ALTER TABLE contas ADD COLUMN cpf_indice CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE');
 await db.beginTransaction();
 try{
  const [rows]=await db.query('SELECT id_conta,cpf_criptografado,cpf_indice'+(campos.has('cpf')?',cpf':'')+' FROM contas FOR UPDATE');
  for(const r of rows){
   if(r.cpf!=null){
    const indice=protecao.indice(r.cpf);
    if(r.cpf_criptografado&&(protecao.decifrar(r.cpf_criptografado,r.id_conta)!==r.cpf||r.cpf_indice!==indice))throw new Error('CPF inconsistente ou chave incorreta.');
    if(!r.cpf_criptografado)await db.execute('UPDATE contas SET cpf_criptografado=?,cpf_indice=? WHERE id_conta=?',[protecao.cifrar(r.cpf,r.id_conta),indice,r.id_conta]);
   }else if(r.cpf_criptografado||r.cpf_indice){
    if(!r.cpf_criptografado||protecao.indice(protecao.decifrar(r.cpf_criptografado,r.id_conta))!==r.cpf_indice)throw new Error('CPF protegido inconsistente ou chave incorreta.');
   }
  }
  await db.commit();
 }catch(e){await db.rollback();throw e;}
 if(campos.has('cpf')){
  const [checks]=await db.query("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='contas' AND CONSTRAINT_NAME='chk_conta_cpf' AND CONSTRAINT_TYPE='CHECK'");
  await db.query('ALTER TABLE contas '+(checks.length?'DROP CHECK chk_conta_cpf, ':'')+'DROP COLUMN cpf, ADD CONSTRAINT chk_conta_cpf_protegido CHECK ((cpf_criptografado IS NULL AND cpf_indice IS NULL) OR (cpf_criptografado IS NOT NULL AND cpf_indice IS NOT NULL AND CHAR_LENGTH(cpf_criptografado)=52 AND CHAR_LENGTH(cpf_indice)=64))');
 }
 console.log('Proteção dos CPFs concluída e validada.');
}finally{await db.end();}
