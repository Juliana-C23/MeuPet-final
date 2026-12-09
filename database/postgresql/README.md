# MeuPet+ — PostgreSQL no Supabase

Esta pasta contém a versão PostgreSQL do modelo relacional que também é mantido em `database/mysql/schema.sql`.

## Arquivos

- `schema.sql`: estrutura PostgreSQL para executar no SQL Editor do projeto Supabase já utilizado pelo MeuPet+.

## O que o script cria

O script cria as mesmas dez entidades do modelo MySQL:

1. `contas`
2. `clinicas`
3. `veterinarios`
4. `animais`
5. `compartilhamentos_animais`
6. `registros_saude`
7. `anexos_registros`
8. `solicitacoes_veterinarios`
9. `encaminhamentos_atendimento`
10. `anexos_atendimentos`

Em instalações novas, preserva as colunas atuais do MySQL, chaves primárias e estrangeiras, restrições únicas, validações, índices, relacionamentos, campos JSON e comportamento de atualização de `atualizado_em`.

## Executar no Supabase

1. Abra o Dashboard do mesmo projeto Supabase que já fornece o Auth do MeuPet+.
2. Entre em **SQL Editor** e crie uma nova consulta.
3. Copie o conteúdo de `database/postgresql/schema.sql`.
4. Revise o projeto selecionado e execute o script.

O banco do Supabase já existe; por isso, o script não contém `CREATE DATABASE` nem `USE`.

O script usa `CREATE TABLE IF NOT EXISTS`, mas isso não é uma migração automática de tabelas preexistentes. Se já houver tabelas com estruturas diferentes no schema `public`, faça backup e compare antes de executar.

## Compatibilidade e migração de dados

- Os identificadores continuam como `CHAR(36)`, para manter o formato usado pelo schema MySQL existente.
- `MEDIUMTEXT` foi convertido para `TEXT`.
- `JSON` foi convertido para `JSONB`.
- Os valores ENUM do MySQL foram representados por colunas textuais com restrições CHECK.
- O comportamento `ON UPDATE CURRENT_TIMESTAMP` foi implementado com trigger PostgreSQL.
- O script cria a estrutura, mas não copia os registros armazenados no MySQL.
- O Supabase Auth permanece independente: o script não cria, apaga ou altera usuários e senhas de `auth.users`.

## Uso local: MySQL permanece ativo

O MeuPet+ continua executando localmente com MySQL, usando o driver mysql2 e as variáveis MYSQL_* existentes. A pasta PostgreSQL é apenas uma alternativa SQL separada; não é executada automaticamente por npm run dev. Não é necessário alterar o .env ou migrar os dados para utilizar o sistema local.

## Atenção: backend e segurança

Adicionar este esquema não conclui sozinho a migração da aplicação. O backend atual precisa ser adaptado do driver MySQL para PostgreSQL, incluindo parâmetros SQL, consultas, transações e tratamento de JSON. Não altere o frontend para conectar diretamente ao banco.

O script habilita RLS e revoga os privilégios diretos de anon e authenticated nas dez tabelas. O acesso permanece reservado ao backend com uma conexão PostgreSQL autorizada; não há políticas permissivas para o cliente. A coluna legada id_clinica_referencia não é criada em instalações novas; em bancos existentes ela é preservada para evitar perda de dados. A chave `service_role` deve permanecer exclusivamente no servidor.

Fotos e anexos continuam representados pelas colunas de texto da estrutura original. Uma migração posterior para Supabase Storage exige alterar o backend e transferir os arquivos; não é feita por este script.
