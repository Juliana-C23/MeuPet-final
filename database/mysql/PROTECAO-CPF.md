# Proteção dos CPFs

O backend cifra o CPF com AES-256-GCM, nonce aleatório e autenticação vinculada ao ID da conta. Um índice HMAC-SHA-256 com chave derivada separadamente permite impedir duplicidades, sem guardar o CPF em claro. O esquema PostgreSQL equivalente é somente para novos bancos; não há migração do backend para PostgreSQL.

## Atualização do banco existente

1. Desligue o backend. Faça backup protegido do banco e restrinja seu acesso (o backup antigo contém CPFs em claro).
2. Gere uma chave exclusiva localmente: `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. Copie o resultado para `CPF_CRYPTO_KEY` no arquivo `backend/.env`. Guarde uma cópia segura fora do Git. Não altere a chave depois de migrar; todas as instâncias que usam o mesmo banco precisam da mesma chave.
4. Na raiz do projeto execute `npm ci`, depois `npm run cpf:proteger --workspace meupet-api`.
5. O script valida e cifra os CPFs existentes, remove a coluna em claro e pode ser reexecutado. Não execute se o backend antigo ainda estiver ativo. Se falhar, mantenha o backend desligado e examine a causa antes de continuar.
6. Inicie com `npm run dev`.

A alteração protege o MySQL, não elimina automaticamente CPFs anteriormente armazenados em metadados do Supabase Auth, backups, logs ou outros serviços. O endpoint de disponibilidade agora usa POST. Use HTTPS em produção. Não execute o schema de criação como migração de banco existente.
