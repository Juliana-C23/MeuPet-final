import { petsEmCache } from '@/lib/tutores-api';
// A lista é carregada da API/MySQL. O cache é apenas memória da sessão React.
export const loadPets = (email: string) => petsEmCache(email) || [];
