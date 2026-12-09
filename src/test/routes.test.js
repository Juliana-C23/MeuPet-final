import { describe, expect, it } from 'vitest';
import { caminhoInicial, paginaPeloCaminho, caminhoDaPagina, rotasPublicas, rotasPrivadas, perfilPeloCaminho } from '@/lib/rotas';
describe('Navegação por URLs', () => {
  it('separa cadastro e login de tutor e clínica', () => {
    expect(rotasPublicas.tutor.signup).toBe('/tutor/cadastro');
    expect(rotasPublicas.tutor.login).toBe('/tutor/login');
    expect(rotasPublicas.clinic.signup).toBe('/clinica/cadastro');
  });
  it('converte páginas do menu em rotas próprias', () => {
    expect(caminhoDaPagina('tutor', 'profile')).toBe('/perfil');
    expect(paginaPeloCaminho('tutor', '/pets')).toBe('pets');
    expect(caminhoDaPagina('clinic', 'dashboard')).toBe('/clinica/painel');
    expect(caminhoDaPagina('vet', 'dashboard')).toBe('/veterinario/painel');
    expect(caminhoDaPagina('vet', 'patients')).toBe('/veterinario/pacientes');
    expect(paginaPeloCaminho('vet', '/veterinario/clinicas')).toBeNull();
  });
  it('não trata rota de outra área como página autorizada', () => {
    expect(paginaPeloCaminho('tutor', '/clinica/painel')).toBeNull();
    expect(perfilPeloCaminho('/veterinario/login')).toBe('vet');
    expect(caminhoInicial('tutor')).toBe('/inicio');
    expect(Object.values(rotasPrivadas.tutor)).not.toContain('/clinica/painel');
  });
});
