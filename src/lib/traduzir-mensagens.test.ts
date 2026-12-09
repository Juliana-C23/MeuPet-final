import { describe, expect, it } from 'vitest';
import { traduzirMensagem } from './traduzir-mensagens';

describe('tradução de notificações do sistema', () => {
  it('traduz erro de senha mínima do Supabase', () => {
    expect(traduzirMensagem('Password should be at least 8 characters.')).toBe('A senha deve ter pelo menos 8 caracteres.');
  });
  it('traduz erros de login e de confirmação', () => {
    expect(traduzirMensagem('Invalid login credentials')).toBe('E-mail ou senha incorretos.');
    expect(traduzirMensagem('Email not confirmed')).toBe('Confirme seu e-mail antes de entrar na conta.');
  });
  it('traduz erros de conta duplicada e limite de envio', () => {
    expect(traduzirMensagem('User already registered')).toBe('Este e-mail já está cadastrado. Faça login.');
    expect(traduzirMensagem('Email rate limit exceeded')).toMatch(/Muitas tentativas/);
  });
  it('mantém mensagens existentes em português', () => {
    expect(traduzirMensagem('Não foi possível cadastrar')).toBe('Não foi possível cadastrar');
  });
  it('usa mensagem genérica para erros em inglês não previstos', () => {
    expect(traduzirMensagem('Password rejected by provider')).toBe('Não foi possível concluir a operação. Confira os dados e tente novamente.');
  });
});
