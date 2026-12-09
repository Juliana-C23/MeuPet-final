// @ts-nocheck — migração inicial com tipagem incremental.
import { useEffect, useState } from "react";
import { backend as supabase } from "@/lib/conexao";

// Exibe somente as clínicas realmente cadastradas no MySQL.
export const useDiretorioClinicas = () => {
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    supabase.rpc("clinic_directory").then(({ data, error: requestError }) => {
      if (!active) return;
      if (requestError) {
        setError(requestError.message || 'Não foi possível carregar clínicas e veterinários.');
        setClinics([]);
      } else {
        setClinics(Array.isArray(data) ? data : []);
        setError('');
      }
    }).catch(() => {
      if (active) { setError('Não foi possível conectar ao servidor de clínicas.'); setClinics([]); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return { clinics, loading, error };
};
