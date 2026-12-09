# MeuPet+ — modelo relacional no MySQL 8.0

O banco `meupet` usa somente **tabelas e colunas em português**. A autenticação e
as senhas permanecem exclusivamente no Supabase Auth.

## Entidades

| Tabela | Finalidade |
| --- | --- |
| `contas` | Identidades dos tutores, das clínicas e dos veterinários |
| `clinicas` | Unidades veterinárias e vínculo com a conta responsável |
| `veterinarios` | Profissionais cadastrados por uma clínica |
| `animais` | Dados cadastrais do pet e tutor responsável |
| `compartilhamentos_animais` | Vínculos e convites entre tutor principal e corresponsáveis |
| `registros_saude` | Consultas, exames, vacinas e tratamentos de cada pet |
| `anexos_registros` | Resultados, laudos e imagens vinculados aos registros |
| `encaminhamentos_atendimento` | Solicitações de consultas, exames, vacinas e tratamentos enviadas à clínica |
| `anexos_atendimentos` | Documentos anexados pelo tutor às solicitações de atendimento |
| `solicitacoes_veterinarios` | Pedidos do veterinário ao tutor, aprovação por pet e controle de acesso |

As colunas `nome_animal`, `raca`, `especie_animal`, `data_nascimento`,
`peso_kg` são persistidas individualmente, permitindo relatórios e índices no Workbench.

Os eventos e anexos são gravados nas tabelas próprias pelo backend. A coluna
`ficha_completa` mantém apenas dados complementares do animal; os registros
médicos são recuperados das tabelas ao abrir a ficha.

## Criar ou recriar o banco do zero

**Cuidado: `database/mysql/schema.sql` não apaga automaticamente as tabelas existentes.** Para uma instalação realmente limpa, exclua o banco `meupet` no Workbench antes de executar o script. Faça backup de qualquer dado que ainda queira conservar. Apagar as contas no aplicativo não significa que todas as tabelas MySQL estejam vazias.

1. Atualize a branch `main` e inicie o **MySQL Server 8.0**.
2. Abra o **MySQL Workbench** e conecte-se ao servidor.
3. Abra **`database/mysql/schema.sql`** e execute todo o script. Ele cria as dez tabelas atuais, inclusive solicitações, encaminhamentos e anexos de atendimentos.
4. Configure `.env` e `backend/.env` com os dados do MySQL e Supabase.
5. Na pasta principal do projeto, execute:

```powershell
npm install
npm run dev
```

Em um banco recriado do zero, não é necessário executar `npm run banco:atualizar` ou os scripts antigos de migração. **Não execute novamente o `schema.sql` em um banco com registros que deseje manter.**

As contas de login e senhas pertencem ao **Supabase Auth**. Este script altera apenas o MySQL, não apaga usuários do Supabase.

## Atualizar um banco existente sem apagar os registros

Depois de fazer backup, use `npm run banco:atualizar`. O comando valida a estrutura, cria as tabelas de compartilhamento, solicitações veterinárias, encaminhamentos e anexos de atendimento que estiverem ausentes e mantém os registros existentes. A migração também trata a tabela legada `transferencias_animais` (salva cópia SQL e remove a tabela antiga). Não utilize a recriação completa se deseja conservar esses dados.

## Consultas de exemplo

```sql
USE meupet;

SELECT id_conta, nome, tipo_conta FROM contas;
SELECT id_clinica, nome, cidade FROM clinicas;
SELECT id_veterinario, nome, crmv, id_clinica FROM veterinarios;
SELECT id_animal, nome_animal, raca, especie_animal, peso_kg FROM animais;
SELECT id_registro, tipo_registro, titulo, situacao FROM registros_saude;
SELECT id_anexo, nome_arquivo FROM anexos_registros;
SELECT id_atendimento, titulo, situacao FROM encaminhamentos_atendimento;
SELECT id_anexo, nome_arquivo FROM anexos_atendimentos;
```

## Integração com o aplicativo

O React continua usando nomes de propriedades como `name`, `events`,
`clinicId` e `vetId`. Essa estrutura de comunicação é independente das
colunas físicas: o backend converte os dados na entrada e na resposta, sem
necessidade de criar tabelas ou views em inglês.

Os valores `tutor`, `clinica`, `veterinario` e os estados dos compartilhamentos
são armazenados em português no MySQL. O backend mantém compatibilidade com
os identificadores da autenticação Supabase e do frontend.

O servidor local utiliza porta 3001 para a API e 8080 para o frontend.
Nunca exponha a chave administrativa do Supabase no React ou no GitHub.

Os testes automáticos do GitHub usam autenticação simulada e banco MySQL
temporário, sem acessar seus dados reais.


## Atualização: solicitações veterinárias e CNPJ

Para uma instalação existente que ainda utiliza o esquema anterior, execute **uma única vez** `migracao-vinculos-veterinarios.sql` no MySQL Workbench antes de iniciar a nova API. Faça backup previamente e verifique CNPJs vazios, inválidos ou duplicados: o novo índice único rejeita duplicatas e o script interrompe nesse caso. O script adiciona a foto de perfil da clínica e a tabela `solicitacoes_veterinarios`.

O veterinário solicita acesso informando apenas o e-mail cadastrado do tutor. O tutor escolhe o pet durante a aprovação. Somente solicitações aceitas permitem visualizar o histórico do paciente. Vários veterinários podem ser autorizados para o mesmo pet. Na instalação nova, a tabela `animais` não tem coluna de veterinário responsável: os vínculos são registrados somente em `solicitacoes_veterinarios` após a aprovação.


Para uma instalação nova, execute apenas `schema.sql` após criar um banco vazio. O arquivo usa `CREATE TABLE IF NOT EXISTS` e não apaga automaticamente tabelas ou dados existentes. Não execute a migração legada sobre uma instalação nova.

## Solicitação de acesso por e-mail do tutor

O veterinário informa **somente o e-mail cadastrado do tutor**. O tutor recebe uma solicitação **dentro do sistema** e seleciona qual pet deseja autorizar. O sistema não envia e-mail externo automaticamente e não revela os pets do tutor ao veterinário antes da aprovação.

Para atualizar um banco já existente sem recriar contas, execute `npm run banco:atualizar` depois de fazer backup. Para instalações novas, o `schema.sql` já inclui a estrutura necessária; ele não apaga automaticamente a base antiga.


## Anexos em solicitações de atendimento

O tutor pode anexar até três arquivos PDF, JPG, PNG ou WebP (até 5 MB cada) ao solicitar consulta, exame, vacina ou tratamento. Os arquivos ficam em `anexos_atendimentos`. O backend só entrega esses documentos ao veterinário depois que o tutor aceita a solicitação de acesso; antes disso, os anexos não são retornados. Após a autorização, o veterinário pode consultar os documentos e registrar observações, diagnóstico e resultado.


As solicitações em `encaminhamentos_atendimento` armazenam os campos específicos de vacina, exame, consulta e tratamento em `detalhes_complementares` (JSON). A migração adiciona essa coluna em bancos existentes sem apagar dados. Os anexos continuam em `anexos_atendimentos`.



## Histórico de exames para veterinários

A seção **Histórico de exames** do painel consulta a rota `GET /api/vet/exams`,
que retorna somente exames concluídos dos pets para os quais o veterinário
autenticado possui uma solicitação de acesso aceita pelo tutor. Ela apresenta
nome do pet e do exame, data de realização, laboratório, resultado, observações
e documentos anexados, que podem ser abertos ou baixados.

A rota reutiliza `registros_saude`, `anexos_registros` e os exames de
atendimentos concluídos em `encaminhamentos_atendimento` e
`anexos_atendimentos`. Não foi criada tabela adicional nem é necessária
alteração no `schema.sql`. Sem autorização aceita, o veterinário não recebe
esses exames nem os arquivos correspondentes.
