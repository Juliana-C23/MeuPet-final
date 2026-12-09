// @ts-nocheck — migração inicial com tipagem incremental.
import { useState } from "react";
import { Link } from "react-router-dom";
import { useNotificacao } from "@/hooks/usar-notificacao";
import logoMeupet from "@/assets/logo-meupet.png";
import { backend as supabase } from '@/lib/conexao';
import { ArrowLeft } from 'lucide-react';
import Botao from './Botao';
import CampoSenha from './CampoSenha';
import { tutorAutenticado } from '@/lib/tutores-api';
import { cpfValido } from '@/lib/cpf';

const TelaLogin = ({ onLogin, onBack, initialLogin = false, onModeChange }) => {
  const { toast } = useNotificacao();
  const isLogin = initialLogin;
  const [form, setForm] = useState({ name: "", cpf: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const formatCPF = (value) => {
    let v = value.replace(/\D/g, "").slice(0, 11);
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    return v;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true); setNotice('');
    try {
      const credentials = { email: form.email.trim().toLowerCase(), password: form.password };
      const cpf = form.cpf.replace(/\D/g, '');
      if (!isLogin) {
        if (!cpfValido(cpf)) throw new Error('Informe um CPF válido.');
        const { data: free, error: cpfError } = await supabase.rpc('cpf_available', { p_cpf: cpf });
        if (cpfError) throw cpfError;
        if (!free) throw new Error('Já existe uma conta com este CPF. Faça login.');
      }
      const { data, error } = isLogin
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp({ ...credentials, options: { data: { name: form.name, cpf } } });
      if (error) throw error;
      if (data.session && data.user) await onLogin(tutorAutenticado(data.user));
      else if (!isLogin) setNotice('Cadastro solicitado! Verifique sua caixa de entrada e spam, confirme seu email pelo link do Supabase e depois faça login.');
      else throw new Error('Não foi possível criar uma sessão. Verifique se seu email foi confirmado.');
    } catch (error) {
      toast({ title: isLogin ? 'Não foi possível entrar' : 'Não foi possível cadastrar', description: error.message, variant: 'destructive' });
    } finally { setBusy(false); }
  };

  return (
    <div className="auth-screen">
      <div className="auth-narrow fade-up">
        <div>
          <img src={logoMeupet} alt="MeuPet+" className="auth-logo" />
          <h3 className="text-center" style={{ fontSize: 24, marginBottom: 20 }}>
            {isLogin ? "Faça Login" : "Crie sua conta"}
          </h3>

          <form onSubmit={handleSubmit} className="stack-sm">
            {!isLogin && (
              <>
                <div className="field">
                  <label className="label" htmlFor="name">Nome do Tutor</label>
                  <input
                    id="name"
                    className="input"
                    placeholder="Seu nome completo"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="cpf">CPF</label>
                  <input
                    id="cpf"
                    className="input"
                    placeholder="XXX.XXX.XXX-XX"
                    maxLength={14}
                    value={form.cpf}
                    onChange={(e) => setForm({ ...form, cpf: formatCPF(e.target.value) })}
                  />
                </div>
              </>
            )}
            <div className="field">
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                className="input"
                placeholder="Insira o seu email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="password">Senha</label>
              <CampoSenha
                id="password"
                placeholder="Insira uma senha"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

          {isLogin && <div style={{textAlign:"right"}}><Link className="link-btn small" to="/recuperar-senha" state={{ origem: "/tutor/login", email: form.email }}>Esqueci minha senha</Link></div>}
            <Botao type="submit" className="btn btn-lg btn-block mt-2" disabled={busy}>
              {busy ? 'Aguarde…' : isLogin ? "Entrar" : "Registrar"}
            </Botao>
            {notice && <p role="status" className="small">{notice}</p>}
          </form>

          <p className="text-center small muted mt-4">
            {isLogin ? "Não tem conta? " : "Já tem conta? "}
            <button type="button" className="link-btn" onClick={() => onModeChange(!isLogin)}>
              {isLogin ? "Crie uma" : "Faça Login"}
            </button>
          </p>
          <Botao className="btn btn-ghost btn-sm mt-2" onClick={onBack} disabled={busy}>
            <ArrowLeft className="icon-sm" /> Voltar
          </Botao>
        </div>

      </div>
    </div>
  );
};

export default TelaLogin;
