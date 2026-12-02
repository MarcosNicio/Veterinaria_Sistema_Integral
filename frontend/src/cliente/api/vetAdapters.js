// Adaptadores: convierten los DTO del backend a las formas que ya usan las pantallas del veterinario.
import { edadTexto, hoyISO, pesoTexto } from "./format.js";

const EMOJI = { perro: ["🐶", "lavender"], gato: ["🐱", "peach"], conejo: ["🐰", "mint"], coneja: ["🐰", "mint"] };

export function aPaciente(m) {
  const [emoji, color] = EMOJI[m.especie?.toLowerCase()] ?? ["🐾", "mint"];
  const ant = m.antecedentesClinicos ?? [];
  const por = (tipo, vacio) => {
    const l = ant.filter((a) => a.tipo === tipo).map((a) => a.descripcion);
    return l.length ? l : [vacio];
  };
  return {
    id: String(m.idMascota),
    idMascota: m.idMascota,
    nombre: m.nombre,
    especie: m.especie,
    raza: m.raza ?? "Sin especificar",
    edad: edadTexto(m.fechaNacimiento),
    sexo: m.sexo === "MACHO" ? "Macho" : "Hembra",
    peso: pesoTexto(m.pesoActualKg),
    propietario: m.nombreCliente,
    telefono: m.telefonoCliente ?? "—",
    correo: "—",
    color,
    emoji,
    fotoUrl: m.fotoUrl,
    alergias: por("ALERGIA", "Ninguna registrada"),
    enfermedades: por("ENFERMEDAD_CRONICA", "Ninguna registrada"),
    cirugias: ant.filter((a) => a.tipo === "CIRUGIA_PREVIA").map((a) => a.descripcion),
    vacunasPrevias: ant.filter((a) => a.tipo === "VACUNA_PREVIA").map((a) => a.descripcion),
    historialPeso: [],
  };
}

export function aCita(c) {
  return {
    id: String(c.idCita),
    idCita: c.idCita,
    veterinarioId: c.idVeterinario ?? null,
    mascotaId: String(c.idMascota),
    nombreMascota: c.nombreMascota ?? "",
    especieMascota: c.especieMascota ?? "",
    fecha: c.fechaHoraInicio.slice(0, 10),
    hora: c.fechaHoraInicio.slice(11, 16),
    duracionMinutos: c.duracionMinutos,
    servicio: c.nombreServicio,
    propietario: c.nombreCliente,
    telefono: c.telefonoCliente,
    notas: c.notas,
    consultorio: c.nombreConsultorio ?? "Por asignar",
    estado: c.estado,
    costoEstimado: c.costoEstimado,
  };
}

export function aProducto(p) {
  return { id: String(p.idProducto), idProducto: p.idProducto, nombre: p.nombre, tipo: p.tipo, stock: p.stockActual, unidad: p.unidadMedida, precio: Number(p.precioUnitario) };
}

// Estado de cada dosis: solo la última aplicación de cada biológico por mascota se evalúa
export function aVacunas(carnet, mascotaId) {
  const hoy = hoyISO();
  const limite = new Date(); limite.setDate(limite.getDate() + 30);
  const lim = limite.toISOString().slice(0, 10);
  const vistos = new Set();
  return carnet.map((c) => {
    const ultima = !vistos.has(c.nombreBiologico.toLowerCase());
    vistos.add(c.nombreBiologico.toLowerCase());
    let estado = "AL DÍA";
    if (!ultima || !c.fechaProximaDosis) estado = "—";
    else if (c.fechaProximaDosis < hoy) estado = "VENCIDA";
    else if (c.fechaProximaDosis <= lim) estado = "PRÓXIMA";
    return { id: `V-${c.idCarnet}`, mascotaId: String(mascotaId), tipo: c.tipo, nombre: c.nombreBiologico, lote: c.lote ?? "—", aplicada: c.fechaAplicacion, proxima: c.fechaProximaDosis ?? c.fechaAplicacion, estado, idConsulta: c.idConsulta };
  });
}

// El backend guarda S en motivoConsulta; aquí se compone y descompone con marcadores para no perder S/O.
export function componerMotivo({ motivo, subjetivo, objetivo }) {
  return `Motivo: ${motivo.trim()}\nSubjetivo: ${subjetivo.trim()}\nObjetivo: ${objetivo.trim()}`;
}
export function separarMotivo(texto) {
  const m = /^Motivo: ([\s\S]*?)\nSubjetivo: ([\s\S]*?)\nObjetivo: ([\s\S]*)$/.exec(texto ?? "");
  return m ? { motivo: m[1], subjetivo: m[2], objetivo: m[3] } : { motivo: texto ?? "", subjetivo: "", objetivo: "" };
}

export function aConsulta(c) {
  const receta = c.receta ?? c.recetas?.[0];
  return {
    ...separarMotivo(c.motivoConsulta),
    diagnostico: c.diagnostico,
    plan: c.observacionesPlan ?? "",
    peso: c.pesoKg != null ? String(c.pesoKg) : "",
    temperatura: c.temperaturaC != null ? String(c.temperaturaC) : "",
    frecuenciaCardiaca: c.frecuenciaCardiaca != null ? String(c.frecuenciaCardiaca) : "",
    frecuenciaRespiratoria: c.frecuenciaRespiratoria != null ? String(c.frecuenciaRespiratoria) : "",
    receta: receta ? { idReceta: receta.idReceta, medicamento: receta.medicamentosDosis, dosis: receta.medicamentosDosis, duracion: "", via: "", indicaciones: receta.indicaciones ?? "", guardada: true } : undefined,
    idConsulta: c.idConsulta,
  };
}

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export function aHorarioSemanal(turnos) {
  const orden = [1, 2, 3, 4, 5, 6, 0];
  return orden.map((d) => {
    const t = turnos.filter((x) => x.diaSemana === d);
    return { dia: DIAS[d], horario: t.length ? t.map((x) => `${x.horaInicio}–${x.horaFin}`).join(" · ") : "Descanso", consultorio: "—" };
  });
}

export function aBloqueo(b) {
  return { id: String(b.idBloqueo), motivo: b.motivo, fechaInicio: b.fechaInicio.slice(0, 10), fechaFin: b.fechaFin.slice(0, 10), horaInicio: b.fechaInicio.slice(11, 16), horaFin: b.fechaFin.slice(11, 16), notas: b.notas ?? "" };
}

export function aPerfil(p) {
  const partes = `${p.nombre} ${p.apellidos}`.trim().split(/\s+/);
  return {
    id: p.idPersonal,
    nombre: `${p.nombre} ${p.apellidos}`.trim(),
    displayName: p.nombre,
    iniciales: `${p.nombre[0] ?? ""}${p.apellidos[0] ?? ""}`.toUpperCase(),
    especialidad: "Medicina veterinaria",
    especies: p.especialidadEspecies ?? "Sin especificar",
    cedula: p.cedulaProfesional ?? "—",
    telefono: p.telefono,
    correo: p.correo,
    _partes: partes,
  };
}
