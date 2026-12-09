// Atualiza o modelo MySQL e arquiva a antiga tabela de transferências antes de removê-la.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import { mysqlConfig } from '../src/mysql-config.ts';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const nomeBanco=process.env.MYSQL_DATABASE||'meupet';
const conexao=await mysql.createConnection(mysqlConfig());
const esperadas={
 contas:['id_conta','tipo_conta','nome','email','foto_perfil'],
 clinicas:['id_clinica','id_conta_responsavel','nome'],
 veterinarios:['id_veterinario','id_clinica','id_conta','nome','crmv'],
 animais:['id_animal','id_tutor','nome_animal','especie_animal','raca','peso_kg','ficha_completa'],
 registros_saude:['id_registro','id_animal','tipo_registro','titulo','resultado'],
 anexos_registros:['id_anexo','id_registro','nome_arquivo'],
 compartilhamentos_animais:['id_compartilhamento','id_animal','id_tutor_principal','id_corresponsavel','situacao']
};
try {
 const [colunas]=await conexao.execute(
  'SELECT TABLE_NAME,COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=?',
  [nomeBanco]
 );
 const existentes=new Map();
 for(const item of colunas){
  if(!existentes.has(item.TABLE_NAME))existentes.set(item.TABLE_NAME,new Set());
  existentes.get(item.TABLE_NAME).add(item.COLUMN_NAME);
 }
 // Preserva os detalhes específicos de cada solicitação (vacinas, exames, consultas e tratamentos).
 if(existentes.get('encaminhamentos_atendimento')?.has('id_atendimento')&&!existentes.get('encaminhamentos_atendimento').has('detalhes_complementares')){
  await conexao.execute('ALTER TABLE encaminhamentos_atendimento ADD COLUMN detalhes_complementares JSON NULL AFTER resultado');
  existentes.get('encaminhamentos_atendimento').add('detalhes_complementares');
  console.log('Coluna encaminhamentos_atendimento.detalhes_complementares adicionada sem apagar dados existentes.');
 }
 // Atualização compatível com bancos já existentes: adiciona somente a coluna da foto.
 if(existentes.get('contas')?.has('id_conta')&&!existentes.get('contas').has('foto_perfil')){
  await conexao.execute('ALTER TABLE contas ADD COLUMN foto_perfil MEDIUMTEXT NULL AFTER data_nascimento');
  existentes.get('contas').add('foto_perfil');
  console.log('Coluna contas.foto_perfil adicionada sem apagar dados existentes.');
 }
 await conexao.execute("CREATE TABLE IF NOT EXISTS compartilhamentos_animais (\n id_compartilhamento CHAR(36) PRIMARY KEY,\n id_animal CHAR(36) NOT NULL,\n id_tutor_principal CHAR(36) NOT NULL,\n id_corresponsavel CHAR(36) NOT NULL,\n situacao ENUM('pendente','aceita','recusada') NOT NULL DEFAULT 'pendente',\n troca_principal ENUM('pendente') NULL,\n criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,\n atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n UNIQUE KEY uq_compartilhamento_pet_tutor (id_animal,id_corresponsavel),\n INDEX idx_compartilhamento_destinatario (id_corresponsavel,situacao),\n CONSTRAINT fk_compartilhamento_pet FOREIGN KEY (id_animal) REFERENCES animais(id_animal) ON DELETE CASCADE,\n CONSTRAINT fk_compartilhamento_principal FOREIGN KEY (id_tutor_principal) REFERENCES contas(id_conta),\n CONSTRAINT fk_compartilhamento_corresponsavel FOREIGN KEY (id_corresponsavel) REFERENCES contas(id_conta)\n) ENGINE=InnoDB;");
 existentes.set('compartilhamentos_animais',new Set(['id_compartilhamento','id_animal','id_tutor_principal','id_corresponsavel','situacao']));

 // Estruturas usadas pelo fluxo de autorização e encaminhamento de atendimentos.
 await conexao.execute(`CREATE TABLE IF NOT EXISTS solicitacoes_veterinarios (
  id_solicitacao CHAR(36) PRIMARY KEY,
  id_animal CHAR(36) NULL,
  id_tutor_destinatario CHAR(36) NOT NULL,
  id_veterinario CHAR(36) NOT NULL,
  situacao ENUM('pendente','aceita','recusada') NOT NULL DEFAULT 'pendente',
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pet_veterinario (id_animal,id_veterinario),
  INDEX idx_vet_situacao (id_veterinario,situacao),
  INDEX idx_solicitacao_tutor (id_tutor_destinatario,situacao),
  CONSTRAINT fk_solicitacao_tutor FOREIGN KEY (id_tutor_destinatario) REFERENCES contas(id_conta) ON DELETE CASCADE,
  CONSTRAINT fk_solicitacao_pet FOREIGN KEY (id_animal) REFERENCES animais(id_animal) ON DELETE CASCADE,
  CONSTRAINT fk_solicitacao_vet FOREIGN KEY (id_veterinario) REFERENCES veterinarios(id_veterinario) ON DELETE CASCADE
 ) ENGINE=InnoDB`);
 await conexao.execute(`CREATE TABLE IF NOT EXISTS encaminhamentos_atendimento (
  id_atendimento CHAR(36) PRIMARY KEY,
  id_animal CHAR(36) NOT NULL,
  id_tutor CHAR(36) NOT NULL,
  id_clinica CHAR(36) NOT NULL,
  id_veterinario CHAR(36) NULL,
  tipo_atendimento ENUM('consulta','exame','vacina','tratamento') NOT NULL,
  titulo VARCHAR(200) NOT NULL,
  data_solicitada DATE NOT NULL,
  motivo TEXT NULL,
  situacao ENUM('solicitado','encaminhado','aguardando_autorizacao','autorizado','realizado','recusado') NOT NULL DEFAULT 'solicitado',
  observacoes_veterinario TEXT NULL,
  diagnostico TEXT NULL,
  resultado TEXT NULL,
  detalhes_complementares JSON NULL,
  id_solicitacao CHAR(36) NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_atendimento_clinica_status (id_clinica,situacao,criado_em),
  INDEX idx_atendimento_vet_status (id_veterinario,situacao,data_solicitada),
  INDEX idx_atendimento_tutor (id_tutor,criado_em),
  CONSTRAINT fk_atendimento_animal FOREIGN KEY (id_animal) REFERENCES animais(id_animal) ON DELETE CASCADE,
  CONSTRAINT fk_atendimento_tutor FOREIGN KEY (id_tutor) REFERENCES contas(id_conta) ON DELETE CASCADE,
  CONSTRAINT fk_atendimento_clinica FOREIGN KEY (id_clinica) REFERENCES clinicas(id_clinica) ON DELETE CASCADE,
  CONSTRAINT fk_atendimento_vet FOREIGN KEY (id_veterinario) REFERENCES veterinarios(id_veterinario) ON DELETE SET NULL,
  CONSTRAINT fk_atendimento_solicitacao FOREIGN KEY (id_solicitacao) REFERENCES solicitacoes_veterinarios(id_solicitacao) ON DELETE SET NULL
 ) ENGINE=InnoDB`);
 await conexao.execute(`CREATE TABLE IF NOT EXISTS anexos_atendimentos (
  id_anexo CHAR(36) PRIMARY KEY,
  id_atendimento CHAR(36) NOT NULL,
  nome_arquivo VARCHAR(255) NOT NULL,
  tipo_arquivo VARCHAR(100) NOT NULL,
  conteudo_arquivo MEDIUMTEXT NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_anexo_atendimento (id_atendimento),
  CONSTRAINT fk_anexo_atendimento FOREIGN KEY (id_atendimento) REFERENCES encaminhamentos_atendimento(id_atendimento) ON DELETE CASCADE
 ) ENGINE=InnoDB`);
 const faltantes=[];
 for(const [tabela,campos] of Object.entries(esperadas)){
  for(const campo of campos){
   if(!existentes.get(tabela)?.has(campo))faltantes.push(tabela+'.'+campo);
  }
 }
 if(faltantes.length)throw new Error(
  'Banco fora do modelo novo. Campos ausentes: '+faltantes.join(', ')+
  '. Execute o schema.sql atualizado em um banco vazio.'
 );
 // Solicitações enviadas pelo e-mail do tutor não têm pet selecionado até aprovação.
 const colSolicitacoes=existentes.get('solicitacoes_veterinarios');
 if(colSolicitacoes){
  if(!colSolicitacoes.has('id_tutor_destinatario')){
   await conexao.query('ALTER TABLE solicitacoes_veterinarios ADD COLUMN id_tutor_destinatario CHAR(36) NULL AFTER id_animal');
   await conexao.query('UPDATE solicitacoes_veterinarios s JOIN animais a ON a.id_animal=s.id_animal SET s.id_tutor_destinatario=a.id_tutor');
   const [[semTutor]]=await conexao.query('SELECT COUNT(*) total FROM solicitacoes_veterinarios WHERE id_tutor_destinatario IS NULL');
   if(semTutor.total)throw new Error('Há solicitações antigas sem tutor correspondente. Corrija antes da migração.');
   await conexao.query('ALTER TABLE solicitacoes_veterinarios MODIFY id_tutor_destinatario CHAR(36) NOT NULL');
   await conexao.query('ALTER TABLE solicitacoes_veterinarios ADD CONSTRAINT fk_solicitacao_tutor FOREIGN KEY (id_tutor_destinatario) REFERENCES contas(id_conta) ON DELETE CASCADE');
   await conexao.query('CREATE INDEX idx_solicitacao_tutor ON solicitacoes_veterinarios(id_tutor_destinatario,situacao)');
   console.log('Destino por e-mail acrescentado às solicitações antigas.');
  }
  const [nulabilidade]=await conexao.execute("SELECT IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME='solicitacoes_veterinarios' AND COLUMN_NAME='id_animal'",[nomeBanco]);
  if(nulabilidade[0]?.IS_NULLABLE==='NO'){
   await conexao.query('ALTER TABLE solicitacoes_veterinarios MODIFY id_animal CHAR(36) NULL');
   console.log('A seleção do pet agora ocorre na aprovação do tutor.');
  }
 }
 // Só remove a estrutura legada depois de verificar o novo modelo.
 if(existentes.has('transferencias_animais')){
  const [[estrutura]]=await conexao.query('SHOW CREATE TABLE transferencias_animais');
  const [registros]=await conexao.query('SELECT * FROM transferencias_animais');
  const pasta=join(dirname(fileURLToPath(import.meta.url)),'../../database/mysql/backups');
  await mkdir(pasta,{recursive:true});
  const instante=new Date().toISOString().replace(/[:.]/g,'-');
  const destino=join(pasta,'transferencias_animais_'+instante+'.sql');
  const colunas=registros.length?Object.keys(registros[0]):[];
  const instrucoes=['-- Backup da tabela legada de transferências','USE meupet;',estrutura['Create Table']+';'];
  for(const registro of registros){
   instrucoes.push('INSERT INTO transferencias_animais ('+colunas.map(c=>conexao.escapeId(c)).join(', ')+') VALUES ('+colunas.map(c=>conexao.escape(registro[c])).join(', ')+');');
  }
  await writeFile(destino,instrucoes.join('\n')+'\n',{flag:'wx',mode:0o600});
  console.log('Backup local das transferências: '+destino);
  await conexao.query('DROP TABLE transferencias_animais');
  console.log('Tabela antiga de transferências removida.');
 }
 if(existentes.get('contas')?.has('cadastros_apos_transferencia')){
  await conexao.query('ALTER TABLE contas DROP COLUMN cadastros_apos_transferencia');
  console.log('Coluna antiga de transferências removida.');
 }
 const [visoesAntigas]=await conexao.execute(
  "SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA=? AND TABLE_NAME IN ('accounts','clinics','veterinarians','pets','pet_transfers')",
  [nomeBanco]
 );
 if(visoesAntigas.length)throw new Error('Há views legadas em inglês: use o novo esquema sem views.');
 console.log('Estrutura do banco em português validada com sucesso.');
} finally {
 await conexao.end();
}
