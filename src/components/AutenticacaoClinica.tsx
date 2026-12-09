// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { useState } from "react";
import { Link } from "react-router-dom";
import { Stethoscope, ArrowLeft } from "lucide-react";
import { useNotificacao } from "@/hooks/usar-notificacao";
import logoMeupet from "@/assets/logo-meupet.png";
import { backend as supabase } from '@/lib/conexao';
import { buscarMinhaClinica } from '@/lib/clinicas-api';
import Botao from './Botao';
import CampoSenha from './CampoSenha';
import {cnpjValido} from '@/lib/cnpj';

const AutenticacaoClinica = ({ onLogin, onBack, initialLogin = false, onModeChange }) => {
  const { toast } = useNotificacao();
  const isLogin = initialLogin;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    name: "",
    cnpj: "",
    city: "",
    email: "",
    password: ""
  });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setNotice('');
    try {
      if(!isLogin){
        if(!cnpjValido(form.cnpj))throw new Error('CNPJ inválido. Verifique os 14 dígitos.');
        const response=await fetch((import.meta.env.VITE_API_URL||'http://localhost:3001/api').replace(/\/$/,'')+'/cnpj-available?cnpj='+encodeURIComponent(form.cnpj.replace(/\D/g,'')));
        if(!response.ok)throw new Error('Não foi possível verificar o CNPJ.');
        if(!(await response.json()).available)throw new Error('Este CNPJ já está cadastrado.');
      }
      const credentials = { email: form.email.trim().toLowerCase(), password: form.password };
      const { data, error } = isLogin
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp({ ...credentials, options: { data: { account_kind: 'clinic', name: form.name, cnpj: form.cnpj.replace(/\D/g,''), city: form.city } } });
      if (error) throw error;
      if (!data.session) {
        if (isLogin) throw new Error('Não foi possível iniciar a sessão. Verifique se seu email foi confirmado.');
        setNotice('Cadastro solicitado! Confira sua caixa de entrada e spam, confirme seu email pelo link do Supabase e depois faça login.');
        return;
      }
      const clinic = await buscarMinhaClinica(data.user);
      if (!clinic) { await supabase.auth.signOut(); throw new Error('Esta conta não tem uma clínica cadastrada. Use um email próprio para a clínica.'); }
      onLogin(clinic);
    } catch (error) { toast({ title: isLogin ? 'Não foi possível entrar na clínica' : 'Não foi possível cadastrar a clínica', description: error.message, variant: 'destructive' }); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-screen">
      <div className="auth-narrow fade-up">
        <img src={logoMeupet} alt="MeuPet+" className="auth-logo" />
        <div className="row" style={{ justifyContent: "center", color: "var(--primary)", marginBottom: 18 }}>
          <Stethoscope className="icon" />
          <h2 style={{ fontSize: 20 }}>Portal da Clínica</h2>
        </div>

        <form onSubmit={submit} className="stack-sm">
          {!isLogin && (
            <>
              <div className="field">
                <label className="label" htmlFor="clinic-name">Nome da Clínica</label>
                <input id="clinic-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label className="label">CNPJ</label>
                  <input className="input" required inputMode="numeric" maxLength={18} placeholder="00.000.000/0000-00" value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} />
                </div>
                <div className="field">
                  <label className="label">Cidade</label>
                  <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </div>
              </div>
            </>
          )}
          <div className="field">
            <label className="label" htmlFor="clinic-email">Email</label>
            <input id="clinic-email" required className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="clinic-password">Senha</label>
            <CampoSenha id="clinic-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          {isLogin && <div style={{textAlign:"right"}}><Link className="link-btn small" to="/recuperar-senha" state={{ origem: "/clinica/login", email: form.email }}>Esqueci minha senha</Link></div>}
          <Botao disabled={busy} type="submit" className="btn btn-lg btn-block mt-2">
            {busy ? 'Aguarde…' : isLogin ? "Entrar" : "Cadastrar Clínica"}
          </Botao>
          {notice && <p role="status" className="small">{notice}</p>}
        </form>

        <p className="text-center small muted mt-4">
          {isLogin ? "Nova clínica? " : "Já tem conta? "}
          <button className="link-btn" type="button" onClick={() => onModeChange(!isLogin)}>
            {isLogin ? "Cadastre-se" : "Faça Login"}
          </button>
        </p>
        <Botao disabled={busy} onClick={onBack} className="btn btn-ghost btn-sm mt-2"><ArrowLeft className="icon-sm" /> Voltar</Botao>
      </div>
    </div>
  );
};

export default AutenticacaoClinica;
