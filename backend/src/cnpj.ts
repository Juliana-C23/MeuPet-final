// Validação dos dígitos verificadores de CNPJ (14 dígitos).
export const cnpjValido = (valor: unknown): boolean => {
 const cnpj = String(valor ?? '').replace(/\D/g, '');
 if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
 const calcular = (tamanho: number) => {
  const pesos = tamanho === 12 ? [5,4,3,2,9,8,7,6,5,4,3,2] : [6,5,4,3,2,9,8,7,6,5,4,3,2];
  const resto = pesos.reduce((soma,peso,i) => soma + Number(cnpj[i])*peso,0)%11;
  return resto < 2 ? 0 : 11-resto;
 };
 return Number(cnpj[12]) === calcular(12) && Number(cnpj[13]) === calcular(13);
};
