import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import {
  aBloqueo, aCita, aConsulta, aHorarioSemanal, aPaciente, aPerfil, aProducto, aVacunas, componerMotivo,
} from "../api/vetAdapters.js";

const VeterinarioDataContext = createContext(null);

const hhmm = (v) => (v?.length === 5 ? `${v}:00` : v);

export function VeterinarioDataProvider({ children }) {
  const { usuario } = useAuth();
  const [estado, setEstado] = useState({ cargando: true, error: null });
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [profile, setProfile] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [consultations, setConsultations] = useState({}); // por id de cita: borrador o consulta guardada
  const [vaccines, setVaccines] = useState([]); // historial cargado por paciente
  const [draftApplications, setDraftApplications] = useState({}); // aplicaciones de carnet pendientes por cita
  const [orders, setOrders] = useState([]);

  const cargar = useCallback(async () => {
    try {
      const [perfil, citas, mascotas, productos, bloqueos, horarios, avisos] = await Promise.all([
        api("/api/personal/mi-perfil"),
        api("/api/recepcion/mis-citas"),
        api("/api/mascotas"),
        api("/api/inventario/productos"),
        api("/api/personal/mi-perfil/bloqueos"),
        api("/api/personal/mi-perfil/horarios"),
        api("/api/notificaciones/mis-notificaciones"),
      ]);
      const perfilAdaptado = aPerfil(perfil);
      const misCitas = citas
        .filter((c) => c.idVeterinario == null || c.idVeterinario === perfilAdaptado.id)
        .map(aCita)
        .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
      setProfile(perfilAdaptado);
      setAppointments(misCitas);
      setPatients(mascotas.map(aPaciente));
      setInventory(productos.map(aProducto));
      setBlocks(bloqueos.map(aBloqueo));
      setSchedule(aHorarioSemanal(horarios));
      setNotifications(avisos.map((n) => ({ id: String(n.idNotificacion), tipo: n.categoria, titulo: n.titulo, mensaje: n.mensaje, fecha: n.fechaEnvio ? new Date(n.fechaEnvio).toLocaleString("es-MX") : "", leida: false })));
      setEstado({ cargando: false, error: null });
    } catch (error) {
      setEstado({ cargando: false, error });
    }
  }, []);

  useEffect(() => { if (usuario) cargar(); }, [usuario, cargar]);

  const getPatient = useCallback((id) => patients.find((p) => p.id === String(id)), [patients]);
  const getAppointment = useCallback((id) => appointments.find((a) => a.id === String(id)), [appointments]);

  // Carga el expediente real de una mascota y lo mezcla en consultas, vacunas y ficha
  const cargarExpediente = useCallback(async (mascotaId) => {
    const exp = await api(`/api/expediente/mascota/${mascotaId}`);
    setConsultations((actual) => {
      const siguiente = { ...actual };
      exp.consultas.forEach((c) => { siguiente[String(c.idCita)] = aConsulta({ ...c, receta: c.recetas?.[0] }); });
      return siguiente;
    });
    setVaccines((actual) => [...actual.filter((v) => v.mascotaId !== String(mascotaId)), ...aVacunas(exp.carnet, mascotaId)]);
    setPatients((actual) => actual.map((p) => p.id === String(mascotaId)
      ? { ...p, historialPeso: exp.curvaPeso.map((x) => Number(x.pesoKg)) }
      : p));
    return exp;
  }, []);

  const saveConsultation = useCallback((citaId, values) => {
    setConsultations((c) => ({ ...c, [citaId]: { ...c[citaId], ...values } }));
  }, []);
  const saveRecipe = useCallback((citaId, receta) => saveConsultation(citaId, { receta }), [saveConsultation]);

  const addVaccine = useCallback((citaId, vaccine) => {
    const producto = inventory.find((p) => p.id === vaccine.productoId);
    if (!producto || producto.stock < 1) throw new Error("No hay existencias disponibles del producto clínico seleccionado.");
    setDraftApplications((d) => ({ ...d, [citaId]: [...(d[citaId] ?? []), vaccine] }));
    setVaccines((v) => [{ ...vaccine, id: `V-borrador-${Date.now()}`, mascotaId: vaccine.mascotaId, borrador: true }, ...v]);
  }, [inventory]);

  // EN_SALA_ESPERA -> EN_ATENCION cuando el veterinario abre la consulta
  const iniciarAtencion = useCallback(async (citaId) => {
    await api(`/api/recepcion/citas/${citaId}/atencion`, { method: "PATCH" });
    setAppointments((a) => a.map((x) => x.id === String(citaId) ? { ...x, estado: "EN_ATENCION" } : x));
  }, []);

  // Una sola llamada atómica: consulta SOAP + receta + insumos + carnet + orden de cobro
  const finishAppointment = useCallback(async (citaId, order) => {
    const cita = getAppointment(citaId);
    const c = consultations[citaId];
    if (!cita || cita.estado !== "EN_ATENCION") throw new Error("La cita debe estar en atención para finalizar la consulta.");
    if (!c || ["motivo", "subjetivo", "objetivo", "diagnostico", "plan"].some((k) => !String(c[k] ?? "").trim())) {
      throw new Error("Completa y guarda todos los apartados SOAP antes de finalizar la consulta.");
    }
    const r = c.receta && !c.receta.guardada ? c.receta : null;
    const cuerpo = {
      idCita: cita.idCita,
      motivoConsulta: componerMotivo(c),
      pesoKg: c.peso ? Number(c.peso) : null,
      temperaturaC: c.temperatura ? Number(c.temperatura) : null,
      frecuenciaCardiaca: c.frecuenciaCardiaca ? Number(c.frecuenciaCardiaca) : null,
      frecuenciaRespiratoria: c.frecuenciaRespiratoria ? Number(c.frecuenciaRespiratoria) : null,
      diagnostico: c.diagnostico.trim(),
      observacionesPlan: c.plan.trim(),
      receta: r ? { medicamentosDosis: `${r.medicamento} (${r.presentacion}) · ${r.cantidad} · ${r.dosis} · ${r.duracion} · vía ${r.via}`, indicaciones: r.indicaciones || null } : null,
      insumos: order.items.map((i) => ({ idProducto: Number(i.productId), cantidad: i.quantity })),
      aplicaciones: (draftApplications[citaId] ?? []).map((a) => ({
        tipo: a.tipo, nombreBiologico: a.nombre, lote: a.lote || null, idProducto: Number(a.productoId), fechaProximaDosis: a.proxima || null,
      })),
    };
    const res = await api("/api/consultas-soap", { method: "POST", body: cuerpo });
    setAppointments((a) => a.map((x) => x.id === String(citaId) ? { ...x, estado: "COMPLETADA" } : x));
    setOrders((o) => [{ id: res.idOrdenCobro, citaId, total: res.totalOrdenCobro, estado: "PENDIENTE_COBRO" }, ...o]);
    setDraftApplications((d) => { const { [citaId]: _, ...resto } = d; return resto; });
    cargar();
    return res;
  }, [getAppointment, consultations, draftApplications, cargar]);

  // Los bloqueos los administra el ADMIN: en el portal del veterinario son de solo lectura
  const saveBlock = useCallback(() => { throw new Error("Los bloqueos de disponibilidad los administra el administrador de la clínica."); }, []);
  const removeBlock = saveBlock;

  const markNotificationRead = useCallback((id) => setNotifications((n) => n.map((x) => x.id === id ? { ...x, leida: true } : x)), []);
  const markNotificationsRead = useCallback(() => setNotifications((n) => n.map((x) => ({ ...x, leida: true }))), []);

  const value = useMemo(() => ({
    ...estado, recargar: cargar,
    appointments, consultations, patients, vaccines, blocks, notifications, orders, inventory, profile, schedule,
    services: [], draftApplications,
    getPatient, getAppointment, saveConsultation, saveRecipe, addVaccine, finishAppointment, iniciarAtencion, cargarExpediente,
    saveBlock, removeBlock, markNotificationRead, markNotificationsRead, setPatients,
  }), [estado, cargar, appointments, consultations, patients, vaccines, blocks, notifications, orders, inventory, profile, schedule, draftApplications,
    getPatient, getAppointment, saveConsultation, saveRecipe, addVaccine, finishAppointment, iniciarAtencion, cargarExpediente, saveBlock, removeBlock, markNotificationRead, markNotificationsRead]);

  if (estado.cargando) return <p className="demo-notice" role="status">Cargando tu jornada…</p>;
  if (estado.error) return <p className="demo-notice" role="alert">{estado.error.message}</p>;
  return <VeterinarioDataContext.Provider value={value}>{children}</VeterinarioDataContext.Provider>;
}

export function useVeterinarioData() {
  const context = useContext(VeterinarioDataContext);
  if (!context) throw new Error("useVeterinarioData debe usarse dentro de VeterinarioDataProvider.");
  return context;
}
