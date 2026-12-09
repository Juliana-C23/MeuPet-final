# MeuPet+

Sistema de saúde animal em React/Vite com **Supabase Auth** para autenticação, API Node.js e banco **MySQL 8.0** administrável pelo Workbench.

**Desenvolvimento:** após configurar os dois arquivos `.env` e instalar dependências (`npm install` na raiz), execute `npm run dev` na raiz para iniciar **site e backend juntos**. O MySQL Server precisa estar ligado.

Para instalar, configurar e executar, consulte [o guia de integração](database/mysql/README.md).

## TypeScript

Frontend **React + TypeScript** (`src/**/*.tsx` e `.ts`) e backend **Express + TypeScript** (`backend/src/servidor.ts`), com `tsx` para executar a API.

Após `npm install`, execute `npm run dev`, `npm run typecheck`, `npm test` e `npm run build`. Interfaces centrais estão em `src/types/modelos.ts`. Alguns componentes maiores receberam `@ts-nocheck` durante a transição e serão tipados progressivamente.
