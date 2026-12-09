// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { useEffect, useRef, useState } from "react";
import {compactarFotoPerfil} from "@/lib/foto-perfil";
import {
  User, Mail, Phone, Calendar, IdCard, PawPrint, Plus, Crown, Save,
  ChevronRight, Syringe, FileHeart, AlertTriangle
} from "lucide-react";
import { useNotificacao } from "@/hooks/usar-notificacao";
import { dataNascimentoValida, dataCalendarioValida, hojeLocal } from "@/lib/regras-datas";
import { loadPets } from "@/types/pet";
import { daysUntil } from "@/lib/alertas-pets";
import { buscarPetsDoTutor, buscarPerfilTutor, salvarPerfilTutor } from '@/lib/tutores-api';

// Máscara brasileira: telefone fixo (10 dígitos) ou celular (11 dígitos).
const formatarTelefone = (valor: string = "") => {
  const digitos = valor.replace(/\D/g, "").slice(0, 11);
  if (!digitos) return "";
  if (digitos.length <= 2) return "(" + digitos;
  const numero = digitos.slice(2);
  const prefixo = numero.length > 8 || numero.startsWith("9") ? 5 : 4;
  return "(" + digitos.slice(0, 2) + ") " + numero.slice(0, prefixo) +
    (numero.length > prefixo ? "-" + numero.slice(prefixo) : "");
};

const Field = ({ label, icon: Icon, children }) => (
  <div className="field">
    <label className="label"><Icon className="icon-sm" /> {label}</label>
    {children}
  </div>
);

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="row" style={{ alignItems: "flex-start", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 12, background: "var(--background)" }}>
    <span className="stat-icon"><Icon className="icon-sm" /></span>
    <div className="flex-1">
      <p className="stat-label">{label}</p>
      <p className="bold truncate">{value}</p>
    </div>
  </div>
);

const PerfilTutor = ({ user, onAddPet, onPremium, onViewPet }) => {
  const { toast } = useNotificacao();
  const [pets, setPets] = useState([]);
  const [profile, setProfile] = useState({ name: user.name, email: user.email });
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const photoRef = useRef(null);

  const selectPhoto = async (event) => {
    const file=event.target.files?.[0]; if(!file)return;
    try {const photo=await compactarFotoPerfil(file);setProfile(p=>({...p,photo}));} catch(error){toast({title:error.message,variant:"destructive"});} finally{event.target.value="";}
  };

  useEffect(() => {
    buscarPetsDoTutor(user.email).then(setPets).catch(() => toast({ title: 'Não foi possível carregar os pets', variant: 'destructive' }));
    buscarPerfilTutor(user).then((details) => setProfile((current) => ({ ...current, ...details, name: user.name, email: user.email }))).catch(() => toast({ title: 'Não foi possível carregar o perfil', variant: 'destructive' }));
  }, [user.email, user.name]);

  const save = async () => {
    const telefone=String(profile.phone||"").replace(/\D/g,"");
    if(telefone&&!/^\d{10,11}$/.test(telefone))return toast({title:"Informe um telefone com DDD e 10 ou 11 dígitos",variant:"destructive"});
    if(profile.birthDate && !dataNascimentoValida(profile.birthDate)){
      toast({title:dataCalendarioValida(profile.birthDate)?'A data de nascimento do tutor não pode ser no futuro':'Data de nascimento inválida',variant:'destructive'});
      return;
    }
    setBusy(true);
    try { await salvarPerfilTutor(user, profile); setEdit(false); toast({ title: 'Perfil atualizado!' }); }
    catch (e) { toast({ title: 'Não foi possível salvar', description: e.message, variant: 'destructive' }); }
    finally { setBusy(false); }
  };

  const canAddPet = pets.length < 2;
  const allEvents = pets.flatMap((p) => p.events.map((ev) => ({ pet: p, ev })));
  const upcoming = allEvents.filter(({ ev }) => ev.status === "agendado").length;
  const done = allEvents.filter(({ ev }) => ev.status === "realizado").length;
  const soon = allEvents.filter(({ ev }) => {
    if (ev.status !== "agendado") return false;
    const d = daysUntil(ev.date);
    return d >= 0 && d <= 7;
  }).length;

  const stats = [
    { icon: PawPrint, label: "Pets", value: pets.length, cls: "" },
    { icon: Syringe, label: "Agendados", value: upcoming, cls: "secondary" },
    { icon: FileHeart, label: "Realizados", value: done, cls: "success" },
    { icon: AlertTriangle, label: "Em 7 dias", value: soon, cls: "amber" }
  ];

  return (
    <section className="section">
      <div className="container container-md stack">
        <div className="card fade-up">
          <div className="card-cover" />
          <div className="card-body">
            <div className="pet-avatar profile">
              {profile.photo ? <img src={profile.photo} alt="Foto do tutor" /> : <User className="icon-lg" />}
            </div>
            {edit && (
              <div className="mt-2">
                <input ref={photoRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={selectPhoto} />
                <button className="btn btn-outline btn-sm" type="button" onClick={() => photoRef.current?.click()}>Escolher foto</button>
                {profile.photo && <button className="btn btn-outline btn-sm" type="button" onClick={() => setProfile((current) => ({ ...current, photo: "" }))}>Remover foto</button>}
                <p className="tiny muted">JPG, PNG ou WebP, até 2 MB.</p>
              </div>
            )}
            <div className="row-between mt-4">
              <div>
                <h2 style={{ fontSize: 28 }}>Meu Perfil</h2>
                <p className="small muted">Tutor cadastrado</p>
              </div>
              <button disabled={busy} className={edit ? "btn" : "btn btn-outline"} onClick={edit ? save : () => setEdit(true)}>
                {edit ? (<><Save className="icon-sm" /> Salvar</>) : "Editar perfil"}
              </button>
            </div>

            <div className="form-grid mt-6">
              {edit ? (
                <>
                  <Field label="Email" icon={Mail}>
                    <input className="input" value={profile.email} disabled />
                  </Field>
                  <Field label="Telefone" icon={Phone}>
                    <input className="input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(71) 93333-3333" value={formatarTelefone(profile.phone || "")} onChange={(e) => setProfile({ ...profile, phone: formatarTelefone(e.target.value) })} />
                  </Field>
                  <Field label="Data de nascimento" icon={Calendar}>
                    <input className="input" type="date" max={hojeLocal()} value={profile.birthDate || ""} onChange={(e) => setProfile({ ...profile, birthDate: e.target.value })} />
                  </Field>
                </>
              ) : (
                <>
                  <InfoRow icon={Mail} label="Email" value={profile.email} />
                  <InfoRow icon={Phone} label="Telefone" value={formatarTelefone(profile.phone || '') || 'Não informado'} />
                  <InfoRow icon={Calendar} label="Nascimento" value={profile.birthDate ? new Date(`${profile.birthDate}T12:00:00`).toLocaleDateString("pt-BR") : 'Não informado'} />
                </>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-4">
          {stats.map((s) => (
            <div key={s.label} className="card stat-card">
              <span className={`stat-icon ${s.cls}`}><s.icon className="icon" /></span>
              <div>
                <p className="stat-label">{s.label}</p>
                <p className="stat-value">{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Meus Pets ({pets.length}/2)</h3>
            {canAddPet ? (
              <button className="btn" onClick={onAddPet}><Plus className="icon-sm" /> Cadastrar Pet</button>
            ) : (
              <button className="btn btn-premium" onClick={onPremium}><Crown className="icon-sm" /> Assinar Premium</button>
            )}
          </div>
          <div className="card-body">
            {pets.length === 0 ? (
              <div className="empty-note">
                <PawPrint className="icon-lg" style={{ margin: "0 auto 8px", color: "var(--primary)" }} />
                Você ainda não cadastrou nenhum pet.
              </div>
            ) : (
              <div className="grid grid-2">
                {pets.map((p) => (
                  <button key={p.id} className="pet-row" onClick={() => onViewPet(p.id)}>
                    <span className="pet-avatar">
                      {p.photo ? <img src={p.photo} alt={p.name} /> : <PawPrint className="icon" />}
                    </span>
                    <span className="flex-1">
                      <span className="bold" style={{ display: "block", fontFamily: "var(--font-heading)" }}>{p.name}</span>
                      <span className="small muted truncate" style={{ display: "block" }}>
                        {p.species === "dog" ? "Cachorro" : p.species === "cat" ? "Gato" : p.speciesOther || "Outro"}
                        {p.breed && ` · ${p.breed}`}
                      </span>
                    </span>
                    <ChevronRight className="icon muted" />
                  </button>
                ))}
              </div>
            )}
            {!canAddPet && (
              <div className="premium-note mt-4">
                <p className="bold">Limite gratuito atingido</p>
                <p className="small">Para cadastrar mais pets, conheça o plano Premium.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default PerfilTutor;
