import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import logoMeupet from '@/assets/logo-meupet.png';
import Botao from './Botao';
import CampoSenha from './CampoSenha';
import { traduzirMensagem } from '@/lib/traduzir-mensagens';

// Sessão exclusiva e temporária: não substitui a sessão normal do navegador.
const criarCliente = () => createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'meupet-recovery' }
});
export default function RecuperarSenha() {
  const location = useLocation();
  const navigate = useNavigate();
  const [client] = useState(criarCliente);
  const params = new URLSearchParams(location.search);
  const token = params.get('type') === 'recovery' ? params.get('token_hash') : null;
  const origem = (location.state as { origem?: string; email?: string } | null)?.origem;
  const voltar = origem === '/tutor/login' || origem === '/clinica/login' || origem === '/veterinario/login' ? origem : '/';
  const [email, setEmail] = useState((location.state as { email?: string } | null)?.email || '');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [busy, setBusy] = useState(false);
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const [concluido, setConcluido] = useState(false);
  const [verificado, setVerificado] = useState(false);
  const redefinindo = Boolean(token || verificado);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setErro(''); setAviso('');
    if (redefinindo && (senha.length < 8 || senha.length > 72 || senha !== confirmacao)) {
      setErro('Informe uma senha de 8 a 72 caracteres e confirme a mesma senha.'); return;
    }
    setBusy(true);
    try {
      if (!redefinindo) {
        const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: window.location.origin + '/recuperar-senha'
        });
        if (error) throw error;
        setAviso('Se houver uma conta com esse e-mail, você receberá um link de recuperação. Confira também a caixa de spam.');
      } else {
        if (!verificado) {
          if (!token) throw new Error('Link inválido. Solicite um novo.');
          const { data, error } = await client.auth.verifyOtp({ token_hash: token, type: 'recovery' });
          if (error || !data.session) throw new Error('Link inválido ou expirado. Solicite um novo.');
          setVerificado(true);
          navigate('/recuperar-senha', { replace: true, state: { origem: voltar } });
        }
        const { error } = await client.auth.updateUser({ password: senha });
        if (error) throw error;
        setSenha(''); setConfirmacao(''); setConcluido(true);
        await client.auth.signOut({ scope: 'local' }).catch(() => {});
      }
    } catch (e) {
      setErro(traduzirMensagem(e instanceof Error ? e.message : 'Não foi possível concluir a operação.'));
    } finally { setBusy(false); }
  }
  return <div className="auth-screen"><div className="auth-narrow fade-up"><div>
    <img src={logoMeupet} alt="MeuPet+" className="auth-logo" />
    <h3 className="text-center" style={{fontSize:24,marginBottom:20}}>{concluido ? 'Senha redefinida' : redefinindo ? 'Crie uma nova senha' : 'Esqueci minha senha'}</h3>
    {concluido ? <p role="status" className="text-center small">Senha alterada com sucesso! Volte para entrar com a nova senha.</p> :
      <form onSubmit={enviar} className="stack-sm">
        {redefinindo ? <>
          <div className="field"><label className="label" htmlFor="nova-senha">Nova senha</label><CampoSenha id="nova-senha" value={senha} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setSenha(e.target.value)} minLength={8} placeholder="No mínimo 8 caracteres" /></div>
          <div className="field"><label className="label" htmlFor="confirmar-senha">Confirmar nova senha</label><CampoSenha id="confirmar-senha" value={confirmacao} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setConfirmacao(e.target.value)} minLength={8} placeholder="Repita a nova senha" /></div>
        </> : <><p className="text-center small muted">Informe o e-mail cadastrado para receber um link de recuperação.</p><div className="field"><label className="label" htmlFor="recovery-email">E-mail</label><input id="recovery-email" className="input" type="email" autoComplete="email" placeholder="Insira o seu email" required value={email} onChange={e=>setEmail(e.target.value)} /></div></>}
        <Botao type="submit" disabled={busy} className="btn btn-lg btn-block mt-2">{busy ? 'Aguarde…' : redefinindo ? 'Salvar nova senha' : 'Enviar link de recuperação'}</Botao>
        {aviso && <p role="status" className="small">{aviso}</p>}
        {erro && <p role="alert" className="small" style={{color:"var(--destructive)"}}>{erro}</p>}
      </form>}
    <Botao disabled={busy} className="btn btn-ghost btn-sm mt-2" onClick={()=>navigate(voltar,{replace:true})}><ArrowLeft className="icon-sm" /> Voltar</Botao>
    {redefinindo && !concluido && <Botao disabled={busy} className="link-btn" onClick={()=>{window.location.replace('/recuperar-senha')}}>Solicitar novo link</Botao>}
  </div></div></div>;
}
