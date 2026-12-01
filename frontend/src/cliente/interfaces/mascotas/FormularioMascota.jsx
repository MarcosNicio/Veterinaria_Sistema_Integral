import { useEffect, useState } from "react";
import { ArrowUp, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, urlArchivo } from "../../api/client.js";
import { hoyISO, textoError } from "../../api/format.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import "./mascotas.css";
import MisMascotas from "./MisMascotas.jsx";

const TIPOS_FOTO = ["image/jpeg", "image/png"];
const MAX_FOTO = 5 * 1024 * 1024;

export default function FormularioMascota() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const [pet, setPet] = useState(null);
  const [cargando, setCargando] = useState(Boolean(id));
  const [archivo, setArchivo] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!id) return;
    api(`/api/mascotas/${id}`).then(setPet).catch((e) => setError(e.message)).finally(() => setCargando(false));
  }, [id]);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  function elegirFoto(evento) {
    const f = evento.target.files?.[0];
    if (!f) return;
    if (!TIPOS_FOTO.includes(f.type)) { setError("La fotografía debe ser JPG o PNG."); return; }
    if (f.size > MAX_FOTO) { setError("La fotografía no debe superar los 5 MB."); return; }
    setError("");
    setArchivo(f);
    setPreview(URL.createObjectURL(f));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const peso = form.get("peso");
    const cuerpo = {
      idCliente: usuario.cliente.idCliente,
      nombre: form.get("nombre").trim(),
      especie: form.get("especie"),
      raza: form.get("raza").trim() || null,
      fechaNacimiento: form.get("nacimiento") || null,
      sexo: form.get("sexo"),
      pesoActualKg: peso ? Number(peso) : null,
      esterilizado: form.get("esterilizado") === "si",
      fotoUrl: pet?.fotoUrl ?? null,
    };
    setEnviando(true);
    setError("");
    try {
      const guardada = pet
        ? await api(`/api/mascotas/${pet.idMascota}`, { method: "PUT", body: cuerpo })
        : await api("/api/mascotas", { method: "POST", body: cuerpo });
      if (archivo) {
        const datos = new FormData();
        datos.append("archivo", archivo);
        await api(`/api/mascotas/${guardada.idMascota}/foto`, { method: "POST", formData: datos });
      }
      navigate("/cliente/mascotas");
    } catch (e) {
      setError(textoError(e));
    } finally {
      setEnviando(false);
    }
  }

  const fotoActual = preview ?? urlArchivo(pet?.fotoUrl);

  return (
    <>
      <MisMascotas />
      <div className="pet-modal-backdrop">
        <section aria-labelledby="pet-modal-title" aria-modal="true" className="pet-modal" role="dialog">
          <header className="pet-modal-heading">
            <div>
              <h1 id="pet-modal-title">{id ? "Editar mascota" : "Registrar mascota"}</h1>
              <p>Completa los datos de tu mascota.</p>
            </div>
            <Link aria-label="Cerrar formulario" className="pet-modal-close" to="/cliente/mascotas"><X size={17} /></Link>
          </header>

          {cargando ? <p className="demo-notice">Cargando…</p> : (
            <form className="pet-modal-form" key={pet?.idMascota ?? "nueva"} onSubmit={handleSubmit}>
              <label className="pet-photo-upload">
                {fotoActual
                  ? <img alt="Vista previa" src={fotoActual} style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover" }} />
                  : <span className="pet-photo-upload-icon"><ArrowUp size={18} /></span>}
                <strong>Subir fotografía</strong>
                <small>JPG o PNG · máx. 5 MB</small>
                <input accept="image/jpeg,image/png" aria-label="Subir fotografía de la mascota" onChange={elegirFoto} type="file" />
              </label>

              <label className="pet-modal-field pet-modal-name">
                <span>Nombre</span>
                <input defaultValue={pet?.nombre} maxLength={80} name="nombre" placeholder="Nombre de la mascota" required />
              </label>
              <label className="pet-modal-field pet-modal-species">
                <span>Especie</span>
                <select defaultValue={pet?.especie ?? ""} name="especie" required>
                  <option disabled value="">Selecciona especie</option>
                  <option>Perro</option>
                  <option>Gato</option>
                  <option>Otra</option>
                </select>
              </label>
              <label className="pet-modal-field pet-modal-breed">
                <span>Raza</span>
                <input defaultValue={pet?.raza ?? ""} maxLength={80} name="raza" placeholder="Raza o mestizo" />
              </label>
              <label className="pet-modal-field pet-modal-birth">
                <span>Fecha de nacimiento</span>
                <input defaultValue={pet?.fechaNacimiento ?? ""} max={hoyISO()} name="nacimiento" type="date" />
              </label>
              <label className="pet-modal-field pet-modal-sex">
                <span>Sexo</span>
                <select defaultValue={pet?.sexo ?? ""} name="sexo" required>
                  <option disabled value="">Selecciona</option>
                  <option value="HEMBRA">Hembra</option>
                  <option value="MACHO">Macho</option>
                </select>
              </label>
              <label className="pet-modal-field pet-modal-weight">
                <span>Peso actual (kg)</span>
                <input defaultValue={pet?.pesoActualKg ?? ""} max="999.99" min="0.01" name="peso" placeholder="0.0" step="0.01" type="number" />
              </label>

              <fieldset className="pet-modal-sterilization">
                <legend>Estado de esterilización</legend>
                <label><input defaultChecked={pet?.esterilizado ?? true} name="esterilizado" type="radio" value="si" /><span>Esterilizado/a</span></label>
                <label><input defaultChecked={pet ? !pet.esterilizado : false} name="esterilizado" type="radio" value="no" /><span>No esterilizado/a</span></label>
              </fieldset>

              {error && <p className="demo-notice" role="alert">{error}</p>}
              <div className="pet-modal-actions">
                <Link className="secondary-button" to="/cliente/mascotas">Cancelar</Link>
                <button className="primary-button" disabled={enviando} type="submit">{pet ? "Guardar cambios" : "Guardar mascota"}</button>
              </div>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
