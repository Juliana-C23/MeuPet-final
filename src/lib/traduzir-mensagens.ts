/**
 * Tradução das mensagens exibidas ao usuário. Serviços de autenticação podem
 * retornar erros em inglês; a interface do MeuPet+ usa português brasileiro.
 */
const mensagens: Array<[RegExp, string]> = [
  [/password should be at least (\d+) characters?/i, 'A senha deve ter pelo menos $1 caracteres.'],
  [/password must be at least (\d+) characters?/i, 'A senha deve ter pelo menos $1 caracteres.'],
  [/password is too short/i, 'A senha é muito curta. Informe pelo menos 8 caracteres.'],
  [/invalid login credentials/i, 'E-mail ou senha incorretos.'],
  [/email not confirmed/i, 'Confirme seu e-mail antes de entrar na conta.'],
  [/email address not confirmed/i, 'Confirme seu e-mail antes de entrar na conta.'],
  [/user already registered|email already registered|already registered/i, 'Este e-mail já está cadastrado. Faça login.'],
  [/email address.*invalid|invalid email|unable to validate email address/i, 'Informe um endereço de e-mail válido.'],
  [/signup[s]? (?:are |is )?disabled|signups not allowed/i, 'O cadastro de novas contas está desativado.'],
  [/email rate limit exceeded|rate limit exceeded|too many requests|request rate limit reached/i, 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.'],
  [/for security purposes.*(\d+) seconds?/i, 'Por segurança, aguarde $1 segundos antes de tentar novamente.'],
  [/new password should be different/i, 'A nova senha deve ser diferente da senha atual.'],
  [/same_password/i, 'Escolha uma senha diferente da atual.'],
  [/weak password|password is too weak/i, 'Escolha uma senha mais forte.'],
  [/token has expired|otp expired|email link is invalid or has expired/i, 'O link de confirmação expirou. Solicite um novo.'],
  [/invalid (?:refresh )?token|jwt expired|session.*expired/i, 'Sua sessão expirou. Entre novamente.'],
  [/failed to fetch|network request failed|network error|fetch failed/i, 'Não foi possível conectar ao servidor. Verifique sua conexão.'],
  [/database error saving new user|database error/i, 'Não foi possível salvar o cadastro. Tente novamente.']
];

export function traduzirMensagem(mensagem?: string | null): string {
  if (!mensagem) return '';
  const texto = String(mensagem).trim();
  for (const [expressao, traducao] of mensagens) {
    if (expressao.test(texto)) return texto.replace(/^.*$/, traducao.replace(/\$(\d+)/g, (_, i) => {
      const valor = texto.match(expressao);
      return valor?.[Number(i)] ?? '';
    }));
  }
  // Erros novos dos provedores não devem aparecer em inglês na interface.
  if (/\b(?:password|invalid|failed|error|request|user|email address|credentials|expired|already|unable|should|must|please|not allowed)\b/i.test(texto)
      && !/[ãõçáéíóúâêôà]/i.test(texto)) {
    return 'Não foi possível concluir a operação. Confira os dados e tente novamente.';
  }
  return texto;
}
