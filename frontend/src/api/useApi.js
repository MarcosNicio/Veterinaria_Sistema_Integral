import { useCallback, useEffect, useState } from "react";

// Carga datos al montar (o cuando cambian las dependencias) y expone estado de carga/error y recarga.
export function useApi(cargador, deps = []) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null });
  const ejecutar = useCallback(() => {
    setEstado((e) => ({ ...e, cargando: true, error: null }));
    return cargador()
      .then((datos) => setEstado({ datos, cargando: false, error: null }))
      .catch((error) => setEstado({ datos: null, cargando: false, error }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { ejecutar(); }, [ejecutar]);
  return { ...estado, recargar: ejecutar };
}
