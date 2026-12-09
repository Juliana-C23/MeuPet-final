// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { useEffect, useState } from 'react';
import { compactarFotoPerfil } from "@/lib/foto-perfil";
import { Stethoscope, Users, BadgeCheck, MapPin, Plus, X, Pencil, Camera, Trash2, AlertTriangle } from 'lucide-react';
import { buscarEquipeClinica, salvarVeterinarioClinica, excluirVeterinarioClinica } from '@/lib/clinicas-api';
import Botao from './Botao';
import AtendimentosClinica from './AtendimentosClinica';
import CampoSenha from './CampoSenha';
import { api } from '@/lib/conexao';
import { useNotificacao } from '@/hooks/usar-notificacao';

const formularioVazio = { name: '', crmv: '', specialties: '', bio: '', photo: '', email: '', password: '' };

const PainelClinica = ({ clinic }) => {
  const { toast } = useNotificacao();
  const [team, definirEquipe] = useState([]);
  const [fotoClinica, definirFotoClinica] = useState(clinic.photo || '');
  const [fotoErro, definirFotoErro] = useState('');
  const atualizarFotoClinica = async (e) => {
    const file=e.target.files?.[0];if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>2*1024*1024){definirFotoErro('Escolha JPG, PNG ou WebP de até 2 MB.');return;}
    try{const photo=await compactarFotoPerfil(file);await api('/clinic/photo',{method:'PUT',body:JSON.stringify({photo})});definirFotoClinica(photo);definirFotoErro('');toast({title:'Foto da clínica atualizada!'});}catch(error){definirFotoErro(error.message||'Não foi possível salvar a foto.');}finally{e.target.value='';}
  };
  const [loading, definirCarregando] = useState(true);
  const [error, definirErro] = useState('');
  const [open, definirFormularioAberto] = useState(false);
  const [editingId, definirIdEdicao] = useState(null);
  const [form, definirFormulario] = useState(formularioVazio);
  const [saving, definirSalvando] = useState(false);
  const [photoLoading, definirCarregandoFoto] = useState(false);
  const [veterinarioParaExcluir, definirVeterinarioParaExcluir] = useState(null);
  const [nomeConfirmacao, definirNomeConfirmacao] = useState('');
  const [senhaExclusao, definirSenhaExclusao] = useState('');
  const [excluindo, definirExcluindo] = useState(false);
  const [erroExclusao, definirErroExclusao] = useState('');
  const confirmarExclusao = async (evento) => {
    evento.preventDefault();
    if (!veterinarioParaExcluir || nomeConfirmacao !== veterinarioParaExcluir.name) return;
    definirExcluindo(true); definirErroExclusao('');
    try {
      await excluirVeterinarioClinica(veterinarioParaExcluir.id,nomeConfirmacao,senhaExclusao);
      definirEquipe((anterior) => anterior.filter(v => v.id !== veterinarioParaExcluir.id));
      definirVeterinarioParaExcluir(null);
      definirNomeConfirmacao('');
      definirSenhaExclusao('');
      toast({title:'Conta do veterinário excluída.'});
    } catch (erro) {
      definirErroExclusao(erro.message || 'Não foi possível excluir o veterinário.');
    } finally { definirExcluindo(false); }
  };
  const carregarEquipe = async () => {
    definirCarregando(true);
    try { definirEquipe(await buscarEquipeClinica(clinic.id)); definirErro(''); }
    catch { definirErro('Não foi possível carregar a equipe. Tente novamente.'); }
    finally { definirCarregando(false); }
  };
  useEffect(() => { carregarEquipe(); }, [clinic.id]);
  useEffect(() => {
    if (!open) return;
    const escape = (e) => { if (e.key === 'Escape' && !saving) definirFormularioAberto(false); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [open, saving]);
  const abrirFormulario = (vet) => {
    definirIdEdicao(vet?.id || null); definirFormulario(vet ? { name: vet.name, crmv: vet.crmv, specialties: vet.specialties, bio: vet.bio, photo: vet.photo } : formularioVazio);
    definirErro(''); definirFormularioAberto(true);
  };
  const photo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) { definirErro('Escolha uma foto JPG, PNG ou WebP de até 2 MB.'); return; }
    definirCarregandoFoto(true);
    try {
      const data = await compactarFotoPerfil(file);
      definirFormulario((current) => ({ ...current, photo: data })); definirErro('');
    } catch { definirErro('Não foi possível abrir a foto.'); }
    finally { definirCarregandoFoto(false); e.target.value = ''; }
  };
  const salvarCadastro = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.crmv.trim() || !form.specialties.trim()) { definirErro('Preencha nome, CRMV e especialidades.'); return; }
    if (!editingId && (!form.email.trim() || form.password.length < 8)) { definirErro('Informe o email de acesso e uma senha de pelo menos 8 caracteres para o veterinário.'); return; }
    definirSalvando(true); definirErro('');
    try {
      const vet = await salvarVeterinarioClinica(clinic.id, form, editingId);
      definirEquipe((current) => editingId ? current.map((v) => v.id === vet.id ? vet : v) : [...current, vet]);
      definirFormularioAberto(false); toast({ title: editingId ? 'Veterinário atualizado!' : 'Veterinário cadastrado!' });
    } catch (e) { definirErro(e.message?.includes('já cadastrado') ? 'Já existe um veterinário com este CRMV nesta clínica.' : 'Não foi possível salvar o veterinário. Tente novamente.'); }
    finally { definirSalvando(false); }
  };
  const estatisticas = [
    { icon: Users, label: 'Veterinários cadastrados', value: String(team.length) },
    { icon: BadgeCheck, label: 'Especialidades na equipe', value: String(new Set(team.flatMap((v) => v.specialties.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))).size) }
  ];

  return (
    <section className="section">
      <div className="container stack">
        <AtendimentosClinica />
        <div className="clinic-hero">
          <span className="pill"><Stethoscope className="icon-sm" /> Portal da Clínica</span>
          <div className="row"><span className="pet-avatar lg">{fotoClinica?<img src={fotoClinica} alt={clinic.name}/>:<Stethoscope className="icon"/>}</span><div><h2>{clinic.name}</h2><label className="small" htmlFor="foto-clinica"><Camera className="icon-sm"/> Alterar foto</label><input id="foto-clinica" type="file" accept="image/jpeg,image/png,image/webp" onChange={atualizarFotoClinica}/></div></div>
          {fotoErro&&<p role="alert" className="small">{fotoErro}</p>}
          <p style={{ opacity: 0.9 }}>{clinic.email}</p>
        </div>

        <div className="grid grid-2">
          {estatisticas.map((s) => (
            <div key={s.label} className="card stat-card">
              <span className="stat-icon"><s.icon className="icon" /></span>
              <div>
                <p className="stat-label">{s.label}</p>
                <p className="stat-value">{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="row-between">
          <h3>Equipe Veterinária</h3>
          <Botao onClick={() => abrirFormulario()}><Plus className="icon-sm" /> Cadastrar veterinário</Botao>
        </div>
        {error && !open && <div role="alert" className="alert alert-danger"><p>{error}</p><Botao className="btn btn-outline" onClick={carregarEquipe}>Tentar novamente</Botao></div>}
        {loading ? <p role="status" className="small muted">Carregando equipe…</p> : team.length === 0 ? <div className="empty-note"><Users className="icon-lg" /><p>Nenhum veterinário cadastrado nesta clínica.</p></div> : <div className="grid grid-3">
          {team.map((v) => <article key={v.id} className="card"><div className="card-body stack-sm">
            <div className="row">
              <span className="pet-avatar">{v.photo ? <img src={v.photo} alt={v.name} /> : <Stethoscope className="icon" />}</span>
              <div className="flex-1"><h4>{v.name}</h4><p className="small muted">{v.crmv}</p></div>
              <Botao className="btn btn-ghost btn-icon" title="Editar veterinário" aria-label={`Editar ${v.name}`} onClick={() => abrirFormulario(v)}><Pencil className="icon-sm" /></Botao>
              <button type="button" className="btn btn-ghost btn-icon" title="Excluir conta do veterinário" aria-label={`Excluir conta de ${v.name}`} onClick={() => { definirVeterinarioParaExcluir(v); definirNomeConfirmacao(''); definirErroExclusao(''); }}><Trash2 className="icon-sm" /></button>
            </div>
            <div className="tag-list">{v.specialties.split(',').map((s) => s.trim()).filter(Boolean).map((s, i) => <span key={i} className="badge badge-secondary">{s}</span>)}</div>
            {v.bio && <p className="small muted">{v.bio}</p>}
            {v.user_id && <p className="tiny muted">Acesso: {v.email}</p>}
            <p className="small bold">{clinic.name}</p>
          </div></article>)}
        </div>}
        {clinic.city && <p className="tiny muted row"><MapPin className="icon-sm" /> {clinic.city}</p>}
      </div>
      {veterinarioParaExcluir && <div className="modal-overlay">
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-exclusao-vet">
          <div className="modal-header">
            <h3 id="titulo-exclusao-vet">Excluir conta do veterinário</h3>
            <button type="button" className="modal-close" aria-label="Fechar" disabled={excluindo} onClick={() => definirVeterinarioParaExcluir(null)}><X className="icon-sm" /></button>
          </div>
          <form onSubmit={confirmarExclusao} className="stack-sm">
            <p className="small row"><AlertTriangle className="icon-sm" /> Esta ação é permanente.</p>
            <p className="small">A conta de <strong>{veterinarioParaExcluir.name}</strong> será excluída do Supabase e da equipe desta clínica. Os pets permanecerão com seus tutores e manterão seus históricos médicos.</p>
            <div className="field"><label className="label" htmlFor="senha-exclusao-vet">Senha da clínica</label><CampoSenha id="senha-exclusao-vet" value={senhaExclusao} onChange={definirSenhaExclusao} placeholder="Confirme sua senha" /></div>
            <label className="label" htmlFor="confirmar-nome-vet">Digite o nome completo: <strong>{veterinarioParaExcluir.name}</strong></label>
            <input id="confirmar-nome-vet" className="input" value={nomeConfirmacao} onChange={(e) => definirNomeConfirmacao(e.target.value)} disabled={excluindo} required autoComplete="off" />
            {erroExclusao && <p role="alert" className="small">{erroExclusao}</p>}
            <div className="row">
              <button className="btn" type="submit" style={{background:'#b91c1c',color:'#fff',visibility:'visible'}} disabled={excluindo || !senhaExclusao || nomeConfirmacao !== veterinarioParaExcluir.name}>{excluindo ? 'Excluindo…' : 'Excluir definitivamente'}</button>
              <button className="btn btn-outline" type="button" disabled={excluindo} onClick={() => definirVeterinarioParaExcluir(null)}>Cancelar</button>
            </div>
          </form>
        </div>
      </div>}
      {open && <div className="modal-overlay"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="vet-form-title">
        <div className="modal-header"><h3 id="vet-form-title">{editingId ? 'Editar veterinário' : 'Cadastrar veterinário'}</h3><Botao disabled={saving || photoLoading} className="modal-close" aria-label="Fechar cadastro" onClick={() => definirFormularioAberto(false)}><X className="icon" /></Botao></div>
        <form className="stack-sm" onSubmit={salvarCadastro}>
          <div className="row"><span className="pet-avatar lg">{form.photo ? <img src={form.photo} alt="Foto do veterinário" /> : <Camera className="icon" />}</span><div className="field flex-1"><label className="label" htmlFor="vet-photo">Foto (opcional)</label><input id="vet-photo" className="input" type="file" accept="image/jpeg,image/png,image/webp" onChange={photo} /><p className="tiny muted">JPG, PNG ou WebP · até 2 MB</p></div></div>
          <div className="field"><label className="label" htmlFor="vet-name">Nome completo *</label><input autoFocus id="vet-name" required maxLength={150} className="input" value={form.name} onChange={(e) => definirFormulario({ ...form, name: e.target.value })} /></div>
          <div className="field"><label className="label" htmlFor="vet-crmv">CRMV e estado *</label><input id="vet-crmv" required maxLength={40} className="input" placeholder="CRMV-BA 12345" value={form.crmv} onChange={(e) => definirFormulario({ ...form, crmv: e.target.value })} /></div>
          <div className="field"><label className="label" htmlFor="vet-specialties">Especialidades *</label><input id="vet-specialties" required maxLength={500} className="input" placeholder="Clínica geral, Dermatologia" value={form.specialties} onChange={(e) => definirFormulario({ ...form, specialties: e.target.value })} /></div>
          <div className="field"><label className="label" htmlFor="vet-bio">Informações profissionais</label><textarea id="vet-bio" rows={3} maxLength={2000} className="textarea" value={form.bio} onChange={(e) => definirFormulario({ ...form, bio: e.target.value })} /></div>
          <div className="field"><label className="label" htmlFor="vet-clinic">Clínica vinculada</label><input id="vet-clinic" className="input" value={clinic.name} disabled /></div>
          {!editingId && (
            <>
              <div className="field"><label className="label" htmlFor="vet-email">Email de acesso *</label><input id="vet-email" required type="email" maxLength={200} className="input" placeholder="email do veterinário" value={form.email} onChange={(e) => definirFormulario({ ...form, email: e.target.value })} /></div>
              <div className="field"><label className="label" htmlFor="vet-password">Senha de acesso *</label><CampoSenha id="vet-password" placeholder="mínimo 8 caracteres" value={form.password} onChange={(e) => definirFormulario({ ...form, password: e.target.value })} /><p className="tiny muted">O veterinário usará este email e senha para entrar no Portal do Veterinário.</p></div>
            </>
          )}
          {error && <p role="alert" className="small">{error}</p>}
          <div className="row"><Botao type="submit" disabled={saving || photoLoading}>{saving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Salvar veterinário'}</Botao><Botao disabled={saving || photoLoading} className="btn btn-outline" onClick={() => definirFormularioAberto(false)}>Cancelar</Botao></div>
        </form>
      </div></div>}
    </section>
  );
};

export default PainelClinica;
