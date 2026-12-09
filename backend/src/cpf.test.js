import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpfValido } from './cpf.ts';
test('CPF com dígitos verificadores corretos', () => {
  assert.equal(cpfValido('529.982.247-25'), true);
  assert.equal(cpfValido('52998224726'), false);
  assert.equal(cpfValido('00000000000'), false);
});
