import { describe, expect, it } from 'vitest';
import { cpfValido } from '@/lib/cpf';

describe('Validação de CPF', () => {
  it('aceita números com dígitos verificadores corretos e CPF formatado', () => {
    expect(cpfValido('52998224725')).toBe(true);
    expect(cpfValido('529.982.247-25')).toBe(true);
  });
  it('recusa dígitos incorretos, sequências repetidas e CPF incompleto', () => {
    expect(cpfValido('52998224726')).toBe(false);
    expect(cpfValido('11111111111')).toBe(false);
    expect(cpfValido('12345678900')).toBe(false);
    expect(cpfValido('123')).toBe(false);
  });
});
