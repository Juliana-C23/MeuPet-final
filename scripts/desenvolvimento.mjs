// Executa frontend (Vite) e backend (Express) com um único npm run dev.
// A API ainda depende do MySQL Server em execução, mas não precisa de outro terminal.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const backend = join(root, 'backend');
const vite = join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const api = join(backend, 'src', 'servidor.ts');

if (!existsSync(vite)) {
  console.error('Dependências do site ausentes. Execute npm install na pasta principal.');
  process.exit(1);
}
// npm workspaces pode instalar os pacotes do backend na raiz (hoisting).
// Conferir a resolução real do módulo é mais confiável que procurar node_modules.
const backendRequire = createRequire(join(backend, 'package.json'));
try {
  backendRequire.resolve('express');
  backendRequire.resolve('mysql2/promise');
  backendRequire.resolve('@supabase/supabase-js');
  backendRequire.resolve('dotenv');
} catch {
  console.error('Dependências da API ausentes. Execute npm install na pasta principal.');
  process.exit(1);
}
if (!existsSync(api)) {
  console.error('Não foi encontrado backend/src/servidor.ts.');
  process.exit(1);
}

const children = [];
let stopping = false;
const stop = (code = 0) => {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (child.exitCode === null) child.kill();
  process.exitCode = code;
};

const start = (label, args, cwd) => {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit', env: process.env });
  children.push(child);
  child.on('error', (error) => {
    console.error(`[${label}] Não foi possível iniciar: ${error.message}`);
    stop(1);
  });
  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.error(`[${label}] Encerrado (código: ${code ?? 'nenhum'}, sinal: ${signal ?? 'nenhum'}).`);
      stop(code || 1);
    }
  });
};

console.log('Iniciando a API (porta 3001) e o site (porta 8080)...');
console.log('O MySQL Server precisa estar ligado. Use Ctrl+C para encerrar ambos.');
start('API', [join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs'), 'watch', 'src/servidor.ts'], backend);
start('Vite', [vite], root);

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
