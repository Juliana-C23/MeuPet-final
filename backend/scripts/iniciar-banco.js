import 'dotenv/config';
import { readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';
import { mysqlConfig } from '../src/mysql-config.ts';
const script = readFileSync(new URL('../../database/mysql/schema.sql',import.meta.url),'utf8');
const db = await mysql.createConnection({...mysqlConfig(),database:undefined});
for(const statement of script.split(';').map(x=>x.trim()).filter(Boolean)) {
  try { await db.query(statement); }
  catch(error) {console.error('Falha no comando SQL:',statement.slice(0,180));throw error;}
}
await db.end();
console.log('Banco e tabelas criados.');
