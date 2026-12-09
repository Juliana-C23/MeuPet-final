import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {criarProtecaoCpf} from './cpf-seguro.ts';
test('CPF cifrado com nonce aleatório, índice estável e autenticação',()=>{
 const p=criarProtecaoCpf(randomBytes(32).toString('hex'));
 const cpf='52998224725',id='conta-teste';
 const a=p.cifrar(cpf,id),b=p.cifrar(cpf,id);
 assert.notEqual(a,b);assert.equal(a.length,52);assert.equal(p.decifrar(a,id),cpf);
 assert.equal(p.indice(cpf),p.indice('529.982.247-25'));
 assert.throws(()=>p.decifrar(a,'outra-conta'));
 assert.throws(()=>criarProtecaoCpf(randomBytes(32).toString('hex')).decifrar(a,id));
 assert.throws(()=>criarProtecaoCpf(''));
 assert.throws(()=>p.indice('11111111111'));
});
