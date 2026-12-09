// @ts-nocheck — migração inicial com tipagem incremental.
// Endereços por área: o navegador pode acessar/recarregar páginas diretamente.
export const rotasPublicas = {
  tutor: { login: '/tutor/login', signup: '/tutor/cadastro' },
  clinic: { login: '/clinica/login', signup: '/clinica/cadastro' },
  vet: { login: '/veterinario/login' }
};
export const rotasPrivadas = {
  tutor: { home: '/inicio', profile: '/perfil', pets: '/pets', clinics: '/clinicas', vets: '/veterinarios', premium: '/premium' },
  clinic: { dashboard: '/clinica/painel', patients: '/clinica/pacientes', clinics: '/clinica/clinicas', vets: '/clinica/veterinarios' },
  vet: { dashboard: '/veterinario/painel', patients: '/veterinario/pacientes', vets: '/veterinario/veterinarios' }
};
export const caminhoInicial = (role) => role === 'tutor' ? '/inicio' : rotasPrivadas[role]?.dashboard || '/';
export const caminhoDaPagina = (role, page) => rotasPrivadas[role]?.[page] || caminhoInicial(role);
export const paginaPeloCaminho = (role, path) =>
  Object.entries(rotasPrivadas[role] || {}).find(([, value]) => value === path)?.[0] || null;
export const perfilPeloCaminho = (path) => {
  if (path.startsWith('/tutor/')) return 'tutor';
  if (path.startsWith('/clinica/')) return 'clinic';
  if (path.startsWith('/veterinario/')) return 'vet';
  if (Object.values(rotasPrivadas.tutor).includes(path)) return 'tutor';
  return null;
};
