// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { useState } from "react";
import { Link } from "react-router-dom";
import { Stethoscope, ArrowLeft } from "lucide-react";
import { useNotificacao } from "@/hooks/usar-notificacao";
import logoMeupet from "@/assets/logo-meupet.png";
import { backend as supabase } from '@/lib/conexao';
import { buscarMeuVeterinario } from '@/lib/clinicas-api';
import Botao from './Botao';
import CampoSenha from './CampoSenha';

const AutenticacaoVeterinario = ({ onLogin, onBack }) => {
  const { toast } = useNotificacao();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const credentials = { email: form.email.trim().toLowerCase(), password: form.password };
      const { data, error } = await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;
      const vet = await buscarMeuVeterinario(data.user);
      if (!vet) { await supabase.auth.signOut(); throw new Error('Esta conta não está vinculada a um veterinário. Peça à sua clínica para cadastrar seu acesso.'); }
      onLogin(vet);
    } catch (error) { toast({ title: 'Não foi possível entrar', description: error.message, variant: 'destructive' }); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-screen">
      <div className="auth-narrow fade-up">
        <img src={logoMeupet} alt="MeuPet+" className="auth-logo" />
        <div className="row" style={{ justifyContent: "center", color: "var(--primary)", marginBottom: 18 }}>
          <Stethoscope className="icon" />
          <h2 style={{ fontSize: 20 }}>Portal do Veterinário</h2>
        </div>

        <form onSubmit={submit} className="stack-sm">
          <div className="field">
            <label className="label" htmlFor="vet-login-email">Email</label>
            <input id="vet-login-email" required className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="vet-login-password">Senha</label>
            <CampoSenha id="vet-login-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div style={{textAlign:"right"}}><Link className="link-btn small" to="/recuperar-senha" state={{ origem: "/veterinario/login", email: form.email }}>Esqueci minha senha</Link></div>
          <Botao disabled={busy} type="submit" className="btn btn-lg btn-block mt-2">
            {busy ? 'Aguarde…' : "Entrar"}
          </Botao>
        </form>

        <p className="small muted mt-4">Use o email e a senha que a sua clínica cadastrou para você.</p>
        <Botao disabled={busy} onClick={onBack} className="btn btn-ghost btn-sm mt-2"><ArrowLeft className="icon-sm" /> Voltar</Botao>
      </div>
    </div>
  );
};

export default AutenticacaoVeterinario;
