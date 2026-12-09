# Arquitetura MeuPet+
- Supabase Auth gerencia cadastro, login, confirmação de email e sessões.
- O backend valida tokens com Supabase Auth; a identidade autorizada corresponde ao ID da conta no MySQL.
- Somente a API Node.js acessa o banco MySQL `meupet`. O frontend React/Vite nunca recebe a senha do banco.
- Chaves privilegiadas Supabase ficam exclusivamente no backend. A aplicação React usa a chave pública.
- Clínicas cadastradas gerenciam somente sua equipe e apenas os veterinários vinculados recebem acesso ao portal veterinário.
- Transferências e limite de pets são aplicados no servidor por transações.
- O Workbench é usado para executar database/mysql/schema.sql e administrar o MySQL Server 8.0.
