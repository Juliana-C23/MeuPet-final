// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  PawPrint, Plus, Pencil, Calendar, Syringe, FileHeart, AlertTriangle, ChevronRight,
  Trash2, ArrowLeft, Crown, FileText, Image as ImageIcon, Download, X, Stethoscope, Pill, Check
} from "lucide-react";
import { useNotificacao } from "@/hooks/usar-notificacao";
import { api } from "@/lib/conexao";
import { loadPets } from "@/types/pet";
import SolicitacoesVeterinarias from "./SolicitacoesVeterinarias";
import { useDiretorioClinicas } from "@/lib/diretorio-clinicas";
import { buscarPetsDoTutor, salvarPetsDoTutor } from '@/lib/tutores-api';
import { obterAlertasPets, daysUntil } from '@/lib/alertas-pets';
import { validarFormularioPet } from '@/lib/formulario-pet';
import {hojeLocal, validarDatasRegistro} from '@/lib/regras-datas';
import CompartilhamentoPets from './CompartilhamentoPets';
import AlertasProximos from './AlertasProximos';
import Botao from './Botao';
import CardAtendimento,{SituacaoAtendimento} from './CardAtendimento';
import {formatarDataBR} from '@/lib/apresentacao-atendimento';
import {compactarFotoPerfil} from '@/lib/foto-perfil';

const arquivoParaDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

const diasRestantes = daysUntil;

const Modal = ({ title, onClose, children, compacto = false }) => (
  <div className="modal-overlay" onClick={onClose}>
    <div className="modal" style={compacto ? { padding: 16, maxWidth: 580 } : undefined} onClick={(e) => e.stopPropagation()}>
      <div className="modal-header">
        <h3 className="modal-title">{title}</h3>
        <button className="modal-close" onClick={onClose} aria-label="Fechar">
          <X className="icon" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const REGISTRO_VAZIO = { type: "vacina", title: "", date: "", status: "agendado", notes: "", clinicId: "", dose: "", doseDate: "", secondDose: "", secondDoseDate: "", nextDate: "", lab: "", result: "", vet: "", reason: "", diagnosis: "", prescription: "", medication: "", endDate: "", instructions: "" };
const ROTULOS_TIPO = { vacina: "Vacina", exame: "Exame", consulta: "Consulta", tratamento: "Tratamento" };
const CAMPOS_DETALHE = [["dose","1ª dose"],["doseDate","Data da 1ª dose","date"],["secondDose","Reforço"],["secondDoseDate","Data da 2ª dose","date"],["nextDate","Próximo reforço","date"],["lab","Laboratório"],["result","Resultado"],["vet","Veterinário"],["reason","Motivo"],["diagnosis","Diagnóstico"],["prescription","Prescrição"],["medication","Medicamentos"],["endDate","Fim do tratamento","date"],["instructions","Orientações"],["tutorNotes","Observações do tutor"]];
const CAMPOS_TIPO = { vacina: ["dose", "doseDate", "secondDose", "nextDate"], exame: ["lab", "result"], consulta: ["vet", "reason", "diagnosis", "prescription"], tratamento: ["medication", "endDate", "instructions"] };
const formatarData = formatarDataBR;

const nomeEspecie = (s, other) => (s === "dog" ? "Cachorro" : s === "cat" ? "Gato" : other || "Outro");

const tempoDesde = (adocao, hoje = hojeLocal()) => {
  const dias = Math.max(0, Math.round((Date.parse(hoje + "T00:00:00Z") - Date.parse(adocao + "T00:00:00Z")) / 86400000));
  return Number.isFinite(dias) ? `${dias} dia${dias === 1 ? "" : "s"}` : null;
};

const PainelTutor = ({ user, onPremium, initialPetId, autoOpenAdd, onConsumed }) => {
  const { toast } = useNotificacao();
  const { clinics, error: clinicDirectoryError } = useDiretorioClinicas();
  const [pets, setLocalPets] = useState(() => loadPets(user.email));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [pendingAppointments,setPendingAppointments]=useState([]);
  const refreshPets = async () => {const [lista,pendentes]=await Promise.all([buscarPetsDoTutor(user.email),api('/pet/appointments/pending')]);setLocalPets(lista);setPendingAppointments(pendentes);};
  const setPets = async (next) => {
    if (saving) return false;
    setSaving(true); setSaveError('');
    try { setLocalPets(await salvarPetsDoTutor(user.email, next)); return true; }
    catch (e) { setSaveError(e.message || 'Não foi possível salvar. Tente novamente.'); await refreshPets().catch(() => {}); return false; }
    finally { setSaving(false); }
  };
  const [selectedId, setSelectedId] = useState(initialPetId || null);
  const [openPet, setOpenPet] = useState(false);
  const [editingPetId, setEditingPetId] = useState(null);
  const [openEvent, setOpenEvent] = useState(false);
  const [expandedEvents,setExpandedEvents]=useState({});
  const photoRef = useRef(null);

  const [petForm, setPetForm] = useState({
    name: "", species: "", breed: "", birthDate: "", weight: "", color: "", photo: "", speciesOther: "", adoptionDate: ""
  });
  const [eventForm, setEventForm] = useState(REGISTRO_VAZIO);
  const [eventFiles, setEventFiles] = useState([]);

  useEffect(() => {
    if (initialPetId) setSelectedId(initialPetId);
  }, [initialPetId]);

  useEffect(() => {
    if (autoOpenAdd) {
      if (loadPets(user.email).length >= 2) onPremium();
      else setOpenPet(true);
      onConsumed?.();
    }
  }, [autoOpenAdd, onConsumed, onPremium, user.email]);

  useEffect(() => {
    refreshPets().catch(() => setSaveError('Não foi possível carregar os pets. Atualize a página.'));
  }, [user.email]);

  // Atualiza a agenda ao retornar à janela após uma aprovação externa.
  useEffect(() => {
    const atualizar = () => {
      if (!saving && !openPet && !openEvent && document.visibilityState === "visible")
        refreshPets().catch(() => {});
    };
    const timer=window.setInterval(atualizar,15000);
    window.addEventListener("focus", atualizar);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", atualizar);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [user.email, saving, openPet, openEvent]);

  const selected = pets.find((p) => p.id === selectedId) || null;
  const cancelarPendente=async(id)=>{if(saving||!window.confirm('Cancelar esta solicitação?'))return;setSaving(true);try{await api('/pet/appointments/'+encodeURIComponent(id),{method:'DELETE'});await refreshPets();toast({title:'Solicitação cancelada!'});}catch(error){toast({title:error.message,variant:'destructive'});}finally{setSaving(false);}};

  const { upcoming: upcomingAlerts, overdue: overdueAlerts } = useMemo(() => obterAlertasPets(pets), [pets]);

  const handleEventFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (eventFiles.length + files.length > 3) { toast({ title: "Anexe no máximo 3 arquivos por solicitação.", variant: "destructive" }); e.target.value = ""; return; }
    try {
      const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
      for (const file of files) if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error("Envie PDF, JPG, PNG ou WebP de até 5 MB por arquivo.");
      const novos = await Promise.all(files.map(async file => ({ name: file.name, mime: file.type, dataUrl: await arquivoParaDataUrl(file) })));
      setEventFiles(current => [...current, ...novos]); e.target.value = "";
    } catch (error) { toast({ title: error.message || "Não foi possível anexar os arquivos.", variant: "destructive" }); e.target.value = ""; }
  };

  const handlePhoto = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { const photo=await compactarFotoPerfil(f); setPetForm(p=>({...p,photo})); } catch(error){toast({title:error.message,variant:"destructive"});} finally {e.target.value="";}
  };

  const submitPet = async (e) => {
    e.preventDefault();
    if (!editingPetId && pets.length >= 2) return onPremium();
    const petError = validarFormularioPet(petForm);
    if (petError) return toast({ title: petError, variant: "destructive" });
    const currentPet = editingPetId ? pets.find((pet) => pet.id === editingPetId) : null;
    if (editingPetId && !currentPet) return toast({ title: "Pet não encontrado", variant: "destructive" });
    const newPet = currentPet ? { ...currentPet, ...petForm } : { ...petForm, id: crypto.randomUUID(), events: [] };
    if (!await setPets(currentPet ? pets.map((pet) => pet.id === editingPetId ? newPet : pet) : [...pets, newPet])) return;
    setPetForm({ name: "", species: "", breed: "", birthDate: "", weight: "", color: "", photo: "", clinicId: "", speciesOther: "", adoptionDate: "" });
    setOpenPet(false);
    setEditingPetId(null);
    toast({ title: currentPet ? "Informações do pet atualizadas!" : `${newPet.name} cadastrado! 🎉` });
  };

  const submitEvent = async (e) => {
    e.preventDefault();
    if (!selected) return;
    const solicitar = eventForm.status !== "realizado";
    const dataRegistro = eventForm.type === "vacina" ? eventForm.doseDate : eventForm.date;
    if (!eventForm.title.trim() || !dataRegistro || (solicitar && !eventForm.clinicId))
      return toast({ title: solicitar ? "Informe título, data e clínica" : "Informe título e data", variant: "destructive" });
    const erroData = validarDatasRegistro({ ...eventForm, date: dataRegistro, status: solicitar ? "agendado" : eventForm.status }, selected.birthDate);
    if (erroData) return toast({ title: erroData, variant: "destructive" });
    if (!solicitar) {
      const { clinicId, ...campos } = eventForm;
      const registro = { ...campos, date: dataRegistro, id: crypto.randomUUID(), title: campos.title.trim(),
        clinicName: clinics.find(c => c.id === clinicId)?.name || "",
        origemRegistro: "tutor", attachments: eventFiles };
      if (!await setPets(pets.map(p => p.id === selected.id ? { ...p, events: [...p.events, registro] } : p))) return;
      setEventForm(REGISTRO_VAZIO); setEventFiles([]); setOpenEvent(false);
      toast({ title: "Registro de saúde salvo!" });
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      await api("/appointments", { method: "POST", body: JSON.stringify({
        petId: selected.id, clinicId: eventForm.clinicId, type: eventForm.type,
        title: eventForm.title, date: dataRegistro, reason: eventForm.reason || eventForm.notes || "", details: Object.fromEntries(Object.entries(eventForm).filter(([key, value]) => !["type", "title", "date", "status", "clinicId"].includes(key) && value !== "" && value !== null && value !== undefined).map(([key, value]) => [key === "notes" ? "tutorNotes" : key, value])), notes: eventForm.notes || "", attachments: eventFiles
      }) });
      setEventForm(REGISTRO_VAZIO); setEventFiles([]); setOpenEvent(false);
      toast({ title: "Solicitação enviada à clínica!" });
      await refreshPets();
    } catch (error) { toast({ title: error.message || "Não foi possível solicitar o atendimento", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const markDone = async (eid) => {
    if (!selected) return;
    const registro=selected.events.find((e)=>e.id===eid);
    if(registro && validarDatasRegistro({...registro,status:'realizado'},selected.birthDate))
      return toast({title:'Não é possível marcar como realizado um procedimento em data futura ou inválida',variant:'destructive'});
    if (registro?.encaminhamento) {
      if (saving || selected.shared) return;
      setSaving(true);
      try {
        await api("/pet/appointments/" + encodeURIComponent(eid) + "/complete", { method: "POST" });
        await refreshPets();
        toast({ title: "Atendimento marcado como realizado!" });
      } catch (error) {
        toast({ title: error.message || "Não foi possível atualizar o atendimento", variant: "destructive" });
      } finally { setSaving(false); }
      return;
    }
    setPets(pets.map((p) => (p.id === selected.id ? { ...p, events: p.events.map((e) => e.id === eid ? { ...e, status: "realizado", doneAt: new Date().toISOString() } : e) } : p)));
  };

  const removeEvent = async (eid) => {
    if (!selected || saving) return;
    const registro = selected.events.find(e => e.id === eid);
    if (!registro || registro.status !== "agendado")
      return toast({ title: "Somente procedimentos agendados podem ser excluídos", variant: "destructive" });
    if (registro.encaminhamento && selected.shared) return;
    if (!window.confirm("Deseja cancelar e excluir este atendimento agendado?")) return;
    if (registro.encaminhamento) {
      setSaving(true);
      try {
        await api("/pet/appointments/" + encodeURIComponent(eid), { method: "DELETE" });
        await refreshPets();
        toast({ title: "Atendimento cancelado!" });
      } catch (error) {
        toast({ title: error.message || "Não foi possível cancelar o atendimento", variant: "destructive" });
      } finally { setSaving(false); }
      return;
    }
    if (await setPets(pets.map(p => p.id === selected.id ? { ...p, events: p.events.filter(e => e.id !== eid) } : p)))
      toast({ title: "Atendimento excluído!" });
  };

  const removePet = async (id) => {
    if (pets.find((pet) => pet.id === id)?.shared) return toast({ title: "Corresponsáveis não podem excluir o pet", variant: "destructive" });
    if (!window.confirm("Deseja excluir este pet?")) return;
    if (await setPets(pets.filter((p) => p.id !== id))) setSelectedId(null);
  };

  const tryAddPet = () => {
    if (pets.length >= 2) return onPremium();
    setEditingPetId(null);
    setPetForm({ name: "", species: "", breed: "", birthDate: "", weight: "", color: "", photo: "", clinicId: "", speciesOther: "", adoptionDate: "" });
    setOpenPet(true);
  };

  const editPet = (pet) => {
    setEditingPetId(pet.id);
    setPetForm({ name: pet.name || "", species: pet.species || "", breed: pet.breed || "", birthDate: pet.birthDate || "", weight: pet.weight ?? "", color: pet.color || "", photo: pet.photo || "", speciesOther: pet.speciesOther || "", adoptionDate: pet.adoptionDate || "" });
    setOpenPet(true);
  };

  const petModal = openPet && (
    <Modal title={editingPetId ? "Editar pet" : "Novo Pet"} onClose={() => setOpenPet(false)}>
      <form onSubmit={submitPet} className="stack-sm">
        <button type="button" className="photo-picker" onClick={() => photoRef.current?.click()}>
          {petForm.photo ? <img src={petForm.photo} alt="" /> : <PawPrint className="icon-lg" />}
        </button>
        <input ref={photoRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handlePhoto} />

        <div className="form-grid">
          <div className="field">
            <label className="label">Nome *</label>
            <input className="input" value={petForm.name} onChange={(e) => setPetForm({ ...petForm, name: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Espécie *</label>
            <select className="select" value={petForm.species} onChange={(e) => setPetForm({ ...petForm, species: e.target.value })}>
              <option value="">Selecione</option>
              <option value="dog">Cachorro</option>
              <option value="cat">Gato</option>
              <option value="other">Outro</option>
            </select>
          </div>
          {petForm.species === "other" && (
            <div className="field">
              <label className="label">Qual espécie? *</label>
              <input className="input" placeholder="Ex.: coelho, pássaro" value={petForm.speciesOther || ""} onChange={(e) => setPetForm({ ...petForm, speciesOther: e.target.value })} />
            </div>
          )}
          <div className="field">
            <label className="label">Raça</label>
            <input className="input" value={petForm.breed} onChange={(e) => setPetForm({ ...petForm, breed: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Cor</label>
            <input className="input" value={petForm.color} onChange={(e) => setPetForm({ ...petForm, color: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Nascimento</label>
            <input className="input" type="date" max={hojeLocal()} value={petForm.birthDate} onChange={(e) => setPetForm({ ...petForm, birthDate: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Data de adoção</label>
            <input className="input" type="date" max={hojeLocal()} value={petForm.adoptionDate || ""} onChange={(e) => setPetForm({ ...petForm, adoptionDate: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Peso (kg)</label>
            <input className="input" type="number" value={petForm.weight} onChange={(e) => setPetForm({ ...petForm, weight: e.target.value })} />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn btn-block mt-2">{saving ? 'Salvando…' : editingPetId ? 'Salvar alterações' : 'Cadastrar'}</button>
        {saveError && <p role="alert" className="small">{saveError}</p>}
      </form>
    </Modal>
  );

  if (selected) {
    const ev = selected.events;
    const items = [
      { icon: Calendar, label: "Agendados", value: ev.filter((e) => e.status === "agendado").length, cls: "secondary" },
      { icon: Syringe, label: "Vacinas", value: ev.filter((e) => e.type === "vacina" && e.status === "realizado").length, cls: "" },
      { icon: FileHeart, label: "Exames", value: ev.filter((e) => e.type === "exame" && e.status === "realizado").length, cls: "success" },
      { icon: Stethoscope, label: "Consultas", value: ev.filter((e) => e.type === "consulta" && e.status === "realizado").length, cls: "amber" },
      { icon: Pill, label: "Tratamentos", value: ev.filter((e) => e.type === "tratamento").length, cls: "secondary" }
    ];
    const sorted = ev.slice().sort((a, b) => a.date.localeCompare(b.date));
    const upcomingList = sorted.filter((e) => e.status === "agendado");
    const historyList = sorted.filter((e) => e.status === "realizado").reverse();

    const renderCard = (item) => {
      const days = diasRestantes(item.date);
      const isSoon = item.status === "agendado" && days >= 0 && days <= 7;
      const isPast = item.status === "agendado" && days < 0;
      const cls = isSoon ? "soon" : isPast ? "late" : item.status === "realizado" ? "done" : "";
      return (
        <div key={item.id} className={`card event-card ${cls}`}>
          <div className="card-body stack-sm">
            <div className="appointment-heading">
              <div className="appointment-identity">
                <span className={`event-icon${item.type === "exame" ? " exam" : ""}`}>
                  {item.type === "vacina" ? <Syringe className="icon" /> : item.type === "consulta" ? <Stethoscope className="icon" /> : item.type === "tratamento" ? <Pill className="icon" /> : <FileHeart className="icon" />}
                </span>
                <div className="appointment-copy">
                  <p className="tiny muted">{ROTULOS_TIPO[item.type] || "Registro"}</p>
                  <p className="bold appointment-title">{item.title}</p>
                  <p className="small muted row" style={{ gap: 6 }}>
                    <Calendar className="icon-sm" /> {formatarData(item.date)}
                  </p>
                  {expandedEvents[item.id] && CAMPOS_DETALHE.filter(([k]) => item[k] && k !== "doseDate" && k !== "vet").map(([k, label, kind]) => (
                    <p key={k} className="small"><span className="muted">{label}:</span> {kind === "date" ? formatarData(item[k]) : item[k]}</p>
                  ))}
                  {item.confirmadoPeloTutor && <p className="tiny muted">Realização confirmada pelo tutor; aguardando informações do veterinário.</p>}
                  {item.origemRegistro === "tutor" && <p className="tiny muted">Informado pelo tutor</p>}
                  {item.clinicName && <p className="small muted">{item.clinicName}</p>}{expandedEvents[item.id] && item.vet && <p className="small">Veterinário: {item.vet}</p>}{expandedEvents[item.id] && item.notes && <p className="small">Observações: {item.notes}</p>}
                </div>
              </div>
              <SituacaoAtendimento status={item.status} date={item.date}/>
            </div>
              <div className="appointment-actions">
                <button type="button" className="btn btn-outline btn-sm" aria-expanded={!!expandedEvents[item.id]} onClick={()=>setExpandedEvents(s=>({...s,[item.id]:!s[item.id]}))}>{expandedEvents[item.id]?"Ocultar detalhes":"Ver detalhes"}</button>
                {item.status === "agendado" && (!item.encaminhamento || !selected.shared) && <>
                  <button className="btn btn-sm btn-outline" disabled={saving || days > 0} onClick={() => markDone(item.id)}><Check className="icon-sm" /> Realizado</button>
                  <button className="btn btn-danger btn-icon" disabled={saving} onClick={() => removeEvent(item.id)} aria-label="Cancelar e excluir atendimento" title="Cancelar e excluir atendimento">
                    <Trash2 className="icon-sm" />
                  </button>
                </>}
              </div>

            {isSoon && (
              <div className="alert alert-warning">
                <AlertTriangle className="icon" />
                <div>
                  <p className="alert-title">Está chegando!</p>
                  <p className="alert-desc">{days === 0 ? "É hoje!" : `Faltam ${days} dia(s).`}</p>
                </div>
              </div>
            )}
            {isPast && (
              <div className="alert alert-danger">
                <AlertTriangle className="icon" />
                <div>
                  <p className="alert-title">Atrasado</p>
                  <p className="alert-desc">Esta data já passou. Atualize o status.</p>
                </div>
              </div>
            )}

            {expandedEvents[item.id] && item.attachments && item.attachments.length > 0 && (
              <div>
                <p className="stat-label" style={{ marginBottom: 6 }}>Anexos</p>
                <div className="tag-list">
                  {item.attachments.map((a, i) => (
                    <a key={i} href={a.dataUrl} download={a.name} target="_blank" rel="noreferrer" className="attachment">
                      {a.mime.startsWith("image/") ? <ImageIcon className="icon-sm" /> : <FileText className="icon-sm" />}
                      <span className="truncate" style={{ maxWidth: 140 }}>{a.name}</span>
                      <Download className="icon-sm muted" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      );
    };

    return (
      <section className="section">
        <div className="container container-sm stack">
          <button className="back-btn" onClick={() => setSelectedId(null)}>
            <ArrowLeft className="icon-sm" /> Voltar para meus pets
          </button>
          {saveError && <p role="alert" className="alert alert-danger">{saveError}</p>}

          <div className="card">
            <div className="card-cover" style={{ height: 72 }} />
            <div className="card-body row" style={{ alignItems: "flex-end" }}>
              <span className="pet-avatar lg">
                {selected.photo ? <img src={selected.photo} alt={selected.name} /> : <PawPrint className="icon-lg" />}
              </span>
              <div className="flex-1">
                <h2 style={{ fontSize: 26 }}>{selected.name}</h2>
                {selected.shared && <span className="badge badge-success">Tutoria compartilhada</span>}
                <p className="muted small">
                  {nomeEspecie(selected.species, selected.speciesOther)}
                  {selected.breed && ` · ${selected.breed}`}
                  {selected.color && ` · ${selected.color}`}
                  {selected.weight && ` · ${selected.weight} kg`}
                </p>
                {selected.birthDate && (
                  <p className="tiny muted">
                    Nascimento: {formatarData(selected.birthDate)}
                  </p>
                )}
                {selected.adoptionDate && (
                  <p className="tiny muted">
                    Adotado em {formatarData(selected.adoptionDate)}
                    {tempoDesde(selected.adoptionDate) !== null && (
                      <> · {tempoDesde(selected.adoptionDate)} com o tutor</>
                    )}
                  </p>
                )}
              </div>
              {!selected.shared && <button className="btn btn-outline btn-sm" onClick={() => editPet(selected)}><Pencil className="icon-sm" /> Editar informações</button>}
              {!selected.shared && <button className="btn btn-danger btn-icon" onClick={() => removePet(selected.id)} aria-label="Excluir pet">
                <Trash2 className="icon" />
              </button>}
            </div>
          </div>

          <SolicitacoesVeterinarias role="tutor" petId={selected.id} onChanged={refreshPets} />
          <div className="card"><div className="card-body stack-sm"><h3>Solicitações de atendimento</h3>{pendingAppointments.filter(x=>x.petId===selected.id).length===0?<p className="small muted">Nenhuma solicitação pendente.</p>:pendingAppointments.filter(x=>x.petId===selected.id).map(x=><CardAtendimento key={x.id} title={x.title} type={x.type||''} date={x.date} status={x.status} subtitle={x.clinicName} actions={x.status!=="recusado"&&<button className="btn btn-outline btn-sm" disabled={saving} onClick={()=>cancelarPendente(x.id)}>Cancelar solicitação</button>}/>)}</div></div>
        <CompartilhamentoPets user={user} pet={selected} onChanged={refreshPets} onPremium={onPremium} />

          <div className="grid grid-3">
            {items.map((s) => (
              <div key={s.label} className="card stat-card">
                <span className={`stat-icon ${s.cls}`}><s.icon className="icon" /></span>
                <div>
                  <p className="stat-label">{s.label}</p>
                  <p className="stat-value">{s.value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="row-between">
            <h3 style={{ fontSize: 20 }}>Histórico de saúde</h3>
            <div className="row"><button className="btn btn-sm" onClick={() => setOpenEvent(true)}>
              <Plus className="icon-sm" /> Adicionar
            </button></div>
          </div>

          {ev.length === 0 ? (
            <div className="empty-note">
              <FileHeart className="icon-lg" style={{ margin: "0 auto 8px", color: "var(--primary)" }} />
              Nenhum registro ainda. Adicione vacinas, exames, consultas ou tratamentos do {selected.name}.
            </div>
          ) : (
            <div className="stack">
              <div>
                <div className="row" style={{ marginBottom: 12 }}>
                  <Calendar className="icon-sm" style={{ color: "var(--primary)" }} />
                  <h4>Próximos · Agendados</h4>
                  <span className="badge badge-secondary">{upcomingList.length}</span>
                </div>
                {upcomingList.length === 0 ? (
                  <div className="empty-note">Nenhum compromisso agendado.</div>
                ) : (
                  <div className="stack-sm">{upcomingList.map(renderCard)}</div>
                )}
              </div>

              <div>
                <div className="row" style={{ marginBottom: 12 }}>
                  <FileHeart className="icon-sm" style={{ color: "var(--success)" }} />
                  <h4>Histórico realizado</h4>
                  <span className="badge badge-secondary">{historyList.length}</span>
                </div>
                {historyList.length === 0 ? (
                  <div className="empty-note">Marque um registro como "Realizado" para ver aqui.</div>
                ) : (
                  <div className="stack-sm">{historyList.map(renderCard)}</div>
                )}
              </div>
            </div>
          )}
        </div>

        {openEvent && (
          <Modal compacto title={eventForm.status !== "realizado" ? "Solicitar atendimento" : "Novo registro de saúde"} onClose={() => { setOpenEvent(false); setEventFiles([]); setEventForm(REGISTRO_VAZIO); }}>
            <form onSubmit={submitEvent} className="stack-sm" style={{ gap: 8 }}>
              <div className="form-grid">
                <div className="field">
                  <label className="label">Tipo</label>
                  <select className="select" value={eventForm.type} onChange={(e) => {setEventFiles([]);setEventForm({ ...REGISTRO_VAZIO, type: e.target.value, status:eventForm.status, clinicId:eventForm.clinicId });}}>
                    <option value="vacina">Vacina</option>
                    <option value="exame">Exame</option>
                    <option value="consulta">Consulta</option>
                    <option value="tratamento">Tratamento</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label">Status</label>
                  <select className="select" value={eventForm.status} onChange={e => setEventForm({ ...eventForm, status: e.target.value })}>
                    
                    <option value="agendado">Agendado</option>
                    <option value="realizado">Realizado</option>
                  </select>
                </div>
              <div className="field">
                <label className="label">Título</label>
                <input className="input" placeholder="Ex: Vacina V10, Hemograma..." value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Clínica para atendimento {eventForm.status !== "realizado" ? "*" : "(opcional)"}</label>
                <select className="select" required={eventForm.status !== "realizado"} value={eventForm.clinicId || ""} onChange={(e) => setEventForm({ ...eventForm, clinicId: e.target.value })}>
                  <option value="">Selecione uma clínica cadastrada</option>
                  {clinics.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.city}</option>)}
                </select>
                {clinicDirectoryError && <p className="tiny muted">{clinicDirectoryError}</p>}
              </div>
              {eventForm.type !== "vacina" && (
              <div className="field">
                <label className="label">{eventForm.type === "tratamento" ? "Início" : "Data"}</label>
                <input className="input" type="date" max={eventForm.status === "realizado" ? hojeLocal() : undefined} value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} />
              </div>
              )}
              </div>
              {eventForm.status === "realizado" && <p className="tiny muted">Registro informado pelo tutor. Não envia solicitação à clínica.</p>}
              <div className="form-grid" style={{ gap: 8 }}>
              {CAMPOS_TIPO[eventForm.type].map((key) => {
                const definicoes = {
                  dose: ["1ª dose", "text", "Ex.: Gripe canina"],
                  doseDate: ["Data da 1ª dose *", "date"],
                  secondDose: ["Reforço", "text", "Ex.: Gripe canina"],
                  nextDate: ["Data do próximo reforço", "date"],
                  lab: ["Laboratório", "text", "Nome do laboratório"],
                  result: ["Resultado / exame solicitado", "textarea"],
                  vet: ["Veterinário (se já souber)", "text", "Nome do profissional"],
                  reason: ["Motivo da consulta", "textarea"],
                  diagnosis: ["Diagnóstico (se já houver)", "textarea"],
                  prescription: ["Prescrição", "textarea"],
                  medication: ["Medicamentos", "textarea"],
                  endDate: ["Data de término", "date"],
                  instructions: ["Orientações do tratamento", "textarea"]
                };
                const [label, kind, placeholder] = definicoes[key];
                return <div className="field" key={key} style={kind === "textarea" ? { gridColumn: "1 / -1" } : undefined}>
                  <label className="label">{label}</label>
                  {kind === "textarea"
                    ? <textarea className="textarea" rows={2} placeholder={placeholder || ""} value={eventForm[key] || ""} onChange={(e) => setEventForm({ ...eventForm, [key]: e.target.value })} />
                    : <input className="input" type={kind} required={key === "doseDate"} max={key === "doseDate" && eventForm.status === "realizado" ? hojeLocal() : undefined} placeholder={placeholder || ""} value={eventForm[key] || ""} onChange={(e) => setEventForm({ ...eventForm, [key]: e.target.value })} />}
                </div>;
              })}
              </div>
              <div className="field">
                <label className="label">Observações / informações complementares</label>
                <textarea className="textarea" rows={2} value={eventForm.notes} onChange={(e) => setEventForm({ ...eventForm, notes: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Documentos e exames anteriores (opcional)</label>
                <input className="input" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" multiple onChange={handleEventFiles} />
                <p className="tiny muted">Até 3 arquivos PDF ou imagens (JPG, PNG, WebP), com no máximo 5 MB cada. O veterinário só poderá visualizar após sua autorização.</p>
                {eventFiles.map((file,index)=><div key={`${file.name}-${index}`} className="row-between small"><span>{file.name}</span><button type="button" className="btn btn-outline btn-sm" onClick={()=>setEventFiles(current=>current.filter((_,i)=>i!==index))}>Remover</button></div>)}
              </div>
              <button type="submit" disabled={saving} className="btn btn-block mt-2">{saving ? 'Salvando…' : eventForm.status !== 'realizado' ? 'Enviar solicitação' : 'Salvar registro'}</button>
              {saveError && <p role="alert" className="small">{saveError}</p>}
            </form>
          </Modal>
        )}
        {petModal}
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container container-md stack">
        <div className="row-between">
          <div>
            <h2 style={{ fontSize: 28 }}>Meus Pets</h2>
            <p className="muted small">
              Olá {user.name.split(" ")[0]}, você tem {pets.length}/2 pets cadastrados.
            </p>
          </div>
          <button className="btn btn-lg" onClick={tryAddPet}>
            <Plus className="icon" /> Cadastrar Pet
          </button>
        </div>

        {saveError && <p role="alert" className="alert alert-danger">{saveError}</p>}
        <CompartilhamentoPets user={user} onChanged={refreshPets} onPremium={onPremium} />

        <AlertasProximos
          upcoming={upcomingAlerts}
          overdue={overdueAlerts}
          onOpenPet={setSelectedId}
        />

        {pets.length === 0 ? (
          <div className="empty-note">
            <PawPrint className="icon-lg" style={{ margin: "0 auto 8px", color: "var(--primary)" }} />
            <p>Você ainda não cadastrou nenhum pet.</p>
            <button className="btn mt-4" onClick={tryAddPet}>
              <Plus className="icon-sm" /> Cadastrar meu primeiro pet
            </button>
          </div>
        ) : (
          <div className="grid grid-2">
            {pets.map((p) => {
              const next = p.events
                .filter((e) => e.status === "agendado")
                .sort((a, b) => a.date.localeCompare(b.date))[0];
              const nextDays = next ? diasRestantes(next.date) : null;
              return (
                <button key={p.id} className="pet-row" onClick={() => setSelectedId(p.id)}>
                  <span className="pet-avatar">
                    {p.photo ? <img src={p.photo} alt={p.name} /> : <PawPrint className="icon" />}
                  </span>
                  <span className="flex-1">
                    <span className="bold" style={{ display: "block", fontFamily: "var(--font-heading)", fontSize: 17 }}>
                      {p.name}
                    </span>
                    <span className="small muted" style={{ display: "block" }}>
                      {nomeEspecie(p.species, p.speciesOther)}
                      {p.breed && ` · ${p.breed}`}
                    </span>
                    {next && nextDays !== null && nextDays >= 0 && nextDays <= 7 && (
                      <span className="tiny bold" style={{ color: "var(--amber-dark)" }}>
                        {next.title} em {nextDays}d
                      </span>
                    )}
                  </span>
                  <ChevronRight className="icon muted" />
                </button>
              );
            })}
          </div>
        )}

        {pets.length >= 2 && (
          <div className="premium-note">
            <Crown className="icon-lg" style={{ margin: "0 auto 8px" }} />
            <p className="bold">Limite do plano gratuito atingido</p>
            <p className="small">Quer cadastrar mais pets? Conheça o Premium.</p>
            <button className="btn btn-premium mt-4" onClick={onPremium}>
              <Crown className="icon-sm" /> Ver Premium
            </button>
          </div>
        )}
      </div>
      {petModal}
    </section>
  );
};

export default PainelTutor;
