// @ts-nocheck — migração inicial com tipagem incremental.
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { caminhoInicial, paginaPeloCaminho, caminhoDaPagina, rotasPublicas, perfilPeloCaminho } from "@/lib/rotas";
import { Menu } from "lucide-react";
import TelaLogin from "@/components/TelaLogin";
import SelecaoPerfil from "@/components/SelecaoPerfil";
import AutenticacaoClinica from "@/components/AutenticacaoClinica";
import SecaoApresentacao from "@/components/SecaoApresentacao";
import SecaoRecursos from "@/components/SecaoRecursos";
import PainelTutor from "@/components/PainelTutor";
import PerfilTutor from "@/components/PerfilTutor";
import PaginaClinicas from "@/components/PaginaClinicas";
import PacientesClinica from "@/components/PacientesClinica";
import PainelClinica from "@/components/PainelClinica";
import AutenticacaoVeterinario from "@/components/AutenticacaoVeterinario";
import PainelVeterinario from "@/components/PainelVeterinario";
import PacientesVeterinario from "@/components/PacientesVeterinario";
import PaginaVeterinarios from "@/components/PaginaVeterinarios";
import PaginaPremium from "@/components/PaginaPremium";
import SecaoPlanos from "@/components/SecaoPlanos";
import Rodape from "@/components/Rodape";
import MenuLateral from "@/components/MenuLateral";
import AlertasProximos from "@/components/AlertasProximos";
import { loadPets } from "@/types/pet";
import { backend as supabase } from '@/lib/conexao';
import { petsEmCache, buscarPetsDoTutor, tutorAutenticado, limparCacheTutor } from '@/lib/tutores-api';
import { buscarMinhaClinica, buscarMeuVeterinario } from '@/lib/clinicas-api';
import { obterAlertasPets } from '@/lib/alertas-pets';
import { toast } from '@/hooks/usar-notificacao';

const PaginaInicial = () => {
  const navigate = useNavigate();
  const { pathname: path } = useLocation();
  const [role, definirPerfil] = useState(null);
  const [user, definirUsuario] = useState(null);
  const page = paginaPeloCaminho(role, path);
  const navegarParaPagina = (next) => navigate(caminhoDaPagina(role, next));
  const [petToOpen, definirPetAberto] = useState(null);
  const [autoOpenAdd, definirCadastroAutomatico] = useState(false);
  const [vetClinicFilter, definirFiltroClinica] = useState(undefined);
  const [sidebarOpen, definirMenuAberto] = useState(false);
  const [authLoading, definirCarregandoAutenticacao] = useState(true);
  const [authError, definirErroAutenticacao] = useState('');

  // Recalculado a cada render: o cache de pets muda fora do estado React.
  const tutorAlerts = role === "tutor" && user
    ? obterAlertasPets(petsEmCache(user.email) || [])
    : { upcoming: [], overdue: [] };
  const petClinicIds = role === "tutor" && user
    ? [...new Set((petsEmCache(user.email) || []).map((p) => p.clinicId).filter(Boolean))]
    : undefined;
  const overdueCount = tutorAlerts.overdue.length;
  useEffect(() => {
    if (role !== "tutor" || !user || !overdueCount) return;
    const key = `meupet-overdue-notified-${user.email}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    const names = tutorAlerts.overdue.slice(0, 3).map(({ pet, ev }) => `${ev.title} (${pet.name})`).join(", ");
    toast({
      title: `🔔 Você tem ${overdueCount} compromisso${overdueCount > 1 ? "s" : ""} sem confirmação`,
      description: `${names}. Se já levou o pet ao veterinário, marque como realizado em Meus Pets.`,
      variant: "destructive",
    });
  }, [role, user, overdueCount]);
  const alertCount = tutorAlerts.upcoming.length + tutorAlerts.overdue.length;

  useEffect(() => {
    let active = true;
    let tentativa = 0;

    const restore = async () => {
      const atual = ++tentativa;
      try {
        // A sessão persistida precisa ser carregada antes de decidir que houve logout.
        // getUser isolado pode terminar durante um refresh de token e causar
        // redirecionamento indevido para o login.
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!active || atual !== tentativa) return;
        if (!session) {
          definirUsuario(null);
          definirPerfil(null);
          definirErroAutenticacao('');
          return;
        }
        const { data: { user: account }, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!account) throw new Error('Não foi possível validar a sessão.');
        const clinic = await buscarMinhaClinica(account);
        const vet = clinic ? null : await buscarMeuVeterinario(account);
        if (!clinic && !vet) await buscarPetsDoTutor(account.email);
        if (!active || atual !== tentativa) return;
        definirUsuario(clinic || vet || tutorAutenticado(account));
        definirPerfil(clinic ? 'clinic' : vet ? 'vet' : 'tutor');
        definirErroAutenticacao('');
      } catch {
        // Uma falha temporária de rede/MySQL não significa sessão encerrada.
        // Preserve a sessão armazenada e permita nova tentativa no refresh.
        if (active && atual === tentativa)
          definirErroAutenticacao('Não foi possível restaurar sua conta. Verifique a conexão com a API e atualize a página.');
      } finally {
        if (active && atual === tentativa) definirCarregandoAutenticacao(false);
      }
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      // INITIAL_SESSION é tratado por restore() abaixo; ignorá-lo evita
      // duas verificações concorrentes na primeira renderização.
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setTimeout(() => { if (active) void restore(); }, 0);
      }
    });
    void restore();
    return () => { active = false; tentativa++; subscription.unsubscribe(); };
  }, []);

  // Impede que uma conta visualize a área de outra por uma URL direta.
  // A sessão é restaurada antes de redirecionar após atualizar a página.
  useEffect(() => {
    if (authLoading || authError) return;
    if (user && role) {
      if (!page) navigate(caminhoInicial(role), { replace: true });
    } else if (!user && path !== '/' && !Object.values(rotasPublicas).some((routes) => Object.values(routes).includes(path))) {
      const requestedRole = perfilPeloCaminho(path);
      navigate(requestedRole ? rotasPublicas[requestedRole].login : '/', { replace: true });
    }
  }, [authLoading, authError, user, role, page, path, navigate]);

  const contaExcluida = async () => {
    const email = user?.email || user?.loginEmail;
    if(role === 'tutor' && email) {
      limparCacheTutor(email);
      sessionStorage.removeItem('meupet-overdue-notified-' + email);
    }
    await supabase.auth.signOut({scope:'local'}).catch(() => {});
    definirMenuAberto(false);
    definirUsuario(null);
    definirPerfil(null);
    navigate('/',{replace:true});
    toast({title:'Conta excluída com sucesso.'});
  };

  const logout = async () => {
    definirMenuAberto(false);
    await supabase.auth.signOut();
    definirUsuario(null);
    definirPerfil(null);
    navigate('/', { replace: true });
  };

  if (authLoading) return <div className="auth-screen"><p role="status">Abrindo sua conta…</p></div>;
  if (authError) return <div className="auth-screen"><p role="alert">{authError}</p></div>;

  if (!user && path === '/') return <SelecaoPerfil onSelect={(r) => navigate(r === 'vet' ? rotasPublicas.vet.login : rotasPublicas[r].signup)} />;
  if (user && role && !page) return <div className="auth-screen"><p role="status">Redirecionando…</p></div>;

  if (!user) {
    const loginRole = perfilPeloCaminho(path);
    if (loginRole === "tutor") {
      return (
        <TelaLogin
          initialLogin={path === rotasPublicas.tutor.login}
          onModeChange={(login) => navigate(login ? rotasPublicas.tutor.login : rotasPublicas.tutor.signup)}
          onBack={() => navigate('/')}
          onLogin={async (u) => {
            await buscarPetsDoTutor(u.email);
            definirUsuario(u);
            definirPerfil('tutor');
            navigate(caminhoInicial('tutor'), { replace: true });
          }}
        />
      );
    }
    if (loginRole === "vet") {
      return (
        <AutenticacaoVeterinario
          onLogin={(u) => {
            definirUsuario(u);
            definirPerfil('vet');
            navigate(caminhoInicial('vet'), { replace: true });
          }}
          onBack={() => navigate('/')}
        />
      );
    }
    return (
      <AutenticacaoClinica
        initialLogin={path === rotasPublicas.clinic.login}
        onModeChange={(login) => navigate(login ? rotasPublicas.clinic.login : rotasPublicas.clinic.signup)}
        onLogin={(u) => {
          definirUsuario(u);
          definirPerfil('clinic');
          navigate(caminhoInicial('clinic'), { replace: true });
        }}
        onBack={() => navigate('/')}
      />
    );
  }

  const tryAddPet = () => {
    const count = loadPets(user.email).length;
    if (count >= 2) {
      navegarParaPagina("premium");
    } else {
      definirPetAberto(null);
      definirCadastroAutomatico(true);
      navegarParaPagina("pets");
    }
  };

  const openPet = (id) => {
    definirPetAberto(id);
    navegarParaPagina("pets");
  };

  const goNav = (p) => {
    definirPetAberto(null);
    definirCadastroAutomatico(false);
    definirFiltroClinica(undefined);
    navegarParaPagina(p);
    definirMenuAberto(false);
  };

  const initialPage = role === "tutor" ? "home" : "dashboard";
  const petCount = role === "tutor" ? loadPets(user.email).length : 0;

  return (
    <div className="app-shell">
      <MenuLateral
        role={role}
        page={page}
        onNavigate={goNav}
        userName={user.name}
        onLogout={logout}
        onDeleteAccount={contaExcluida}
        userEmail={user.email || user.loginEmail}
        open={sidebarOpen}
        onClose={() => definirMenuAberto(false)}
        alertCount={alertCount}
      />

      <div className="app-content">
        <header className="app-topbar">
          <button
            className="sidebar-toggle"
            aria-label="Abrir menu"
            onClick={() => definirMenuAberto((o) => !o)}
          >
            <Menu className="icon" />
          </button>
          <div className="flex-1" />
          <span className="small bold hide-mobile">Olá, {role === "clinic" ? user.name : user.name.split(" ")[0]}!</span>
        </header>

        <main className="app-main">
          {role === "tutor" && (
            <>
              {page === "home" && (
                <>
                  {alertCount > 0 && (
                    <div className="container" style={{ paddingTop: 24 }}>
                      <AlertasProximos
                        upcoming={tutorAlerts.upcoming}
                        overdue={tutorAlerts.overdue}
                        onOpenPet={openPet}
                      />
                    </div>
                  )}
                  <SecaoApresentacao
                    onAddPet={tryAddPet}
                    onPlans={() => navegarParaPagina("premium")}
                    canAddPet={petCount < 2}
                    petCount={petCount}
                  />
                  <SecaoPlanos onSubscribe={() => navegarParaPagina("premium")} />
                  <SecaoRecursos />
                </>
              )}
              {page === "profile" && (
                <PerfilTutor
                  user={user}
                  onAddPet={tryAddPet}
                  onPremium={() => navegarParaPagina("premium")}
                  onViewPet={openPet}
                />
              )}
              {page === "pets" && (
                <PainelTutor
                  user={user}
                  onPremium={() => navegarParaPagina("premium")}
                  initialPetId={petToOpen}
                  autoOpenAdd={autoOpenAdd}
                  onConsumed={() => definirCadastroAutomatico(false)}
                />
              )}
              {page === "clinics" && (
                <PaginaClinicas
                  onlyIds={petClinicIds}
                  onViewVets={(id) => {
                    definirFiltroClinica(id);
                    navegarParaPagina("vets");
                  }}
                />
              )}
              {page === "vets" && (
                <PaginaVeterinarios
                  onlyIds={petClinicIds}
                  myPets={petsEmCache(user.email) || []}
                  filterClinicId={vetClinicFilter}
                  onBack={
                    vetClinicFilter
                      ? () => {
                          definirFiltroClinica(undefined);
                          navegarParaPagina("clinics");
                        }
                      : undefined
                  }
                />
              )}
              {page === "premium" && <PaginaPremium onBack={() => navegarParaPagina(initialPage)} />}
            </>
          )}
          {role === "clinic" && (
            <>
              {page === "dashboard" && <PainelClinica clinic={user} />}
              {page === "patients" && <PacientesClinica />}
              {page === "vets" && (
                <PaginaVeterinarios
                  fixedClinicId={user.id}
                  filterClinicId={vetClinicFilter}
                  onBack={
                    vetClinicFilter
                      ? () => {
                          definirFiltroClinica(undefined);
                          navegarParaPagina("clinics");
                        }
                      : undefined
                  }
                />
              )}
            </>
          )}
          {role === "vet" && (
            <>
              {page === "dashboard" && <PainelVeterinario vet={user} />}
              {page === "patients" && <PacientesVeterinario />}
              {page === "vets" && <PaginaVeterinarios fixedClinicId={user.clinic_id} />}
            </>
          )}
        </main>
        <Rodape />
      </div>
    </div>
  );
};

export default PaginaInicial;
