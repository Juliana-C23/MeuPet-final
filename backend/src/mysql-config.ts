import { readFileSync } from 'node:fs';
import type { ConnectionOptions } from 'mysql2/promise';

/** Configuração comum da API e dos scripts, com TLS opcional e CA confiável. */
export function mysqlConfig(env: NodeJS.ProcessEnv = process.env): ConnectionOptions {
  const ca = env.MYSQL_SSL_CA;
  return {
    host: env.MYSQL_HOST || '127.0.0.1',
    port: Number(env.MYSQL_PORT || 3306),
    user: env.MYSQL_USER || 'root',
    password: env.MYSQL_PASSWORD || '',
    database: env.MYSQL_DATABASE || 'meupet',
    ...(ca ? { ssl: { ca: readFileSync(ca, 'utf8'), rejectUnauthorized: true } } : {}),
  };
}
