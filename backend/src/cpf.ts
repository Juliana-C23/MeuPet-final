// Validação dos dígitos verificadores do CPF (não consulta situação cadastral).
export function cpfValido(value: string | null | undefined): boolean {
  const cpf = String(value || '').replace(/\D/g, '');
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (size: number): number => {
    const sum = [...cpf.slice(0, size)].reduce((total, n, i) => total + Number(n) * (size + 1 - i), 0);
    return ((sum * 10) % 11) % 10;
  };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}
