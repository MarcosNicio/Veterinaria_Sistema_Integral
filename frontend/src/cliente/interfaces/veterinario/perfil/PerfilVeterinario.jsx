import { useState } from "react";
import { BadgeCheck, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { useVeterinarioData } from "../../../contexts/VeterinarioDataContext.jsx";
import { api } from "../../../api/client.js";
import { textoError } from "../../../api/format.js";
import { VeterinarioPageHeader, VeterinarioPanel } from "../../../components/VeterinarioUI.jsx";

export default function PerfilVeterinario() {
  const { profile, schedule: professionalSchedule } = useVeterinarioData();
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function updatePassword(event) {
    event.preventDefault();
    if (!/^(?=.*\p{L})(?=.*\d).{8,72}$/u.test(passwords.next)) {
      setError("La nueva contraseña debe tener de 8 a 72 caracteres, con al menos una letra y un número.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setError("La confirmación no coincide con la nueva contraseña.");
      return;
    }
    try {
      await api("/api/auth/cambiar-password", { method: "PATCH", body: { passwordActual: passwords.current, nuevaPassword: passwords.next } });
      setError("");
      setNotice("Contraseña actualizada correctamente.");
      setPasswords({ current: "", next: "", confirm: "" });
    } catch (e) {
      setNotice("");
      setError(textoError(e));
    }
  }

  return (
    <div className="vet-page">
      <VeterinarioPageHeader title="Perfil profesional" description="Administra tus datos, credenciales y horario de consulta." action={<span className="vet-profile-pill"><ShieldCheck size={16} /> Cuenta veterinaria</span>} />
      <div className="vet-page-grid">
        <div className="vet-main-column">
          <VeterinarioPanel title="Información profesional" action={<BadgeCheck size={16} color="#168f8a" />}>
            <div className="vet-form-grid">
              {[["Nombre profesional", profile.nombre], ["Especies de atención", profile.especies], ["Cédula profesional", profile.cedula], ["Correo electrónico", profile.correo], ["Teléfono", profile.telefono]].map(([label, value]) => <label className="vet-form-field" key={label}>{label}<input readOnly value={value} /></label>)}
            </div>
            <p className="muted-copy">Tus datos profesionales los administra la clínica. Si alguno es incorrecto, solicita la corrección a administración.</p>
          </VeterinarioPanel>
          <VeterinarioPanel title="Seguridad de la cuenta">
            <form className="vet-soap-section" onSubmit={updatePassword}>
              <label className="vet-form-field">Contraseña actual<input autoComplete="current-password" onChange={(event) => setPasswords((current) => ({ ...current, current: event.target.value }))} required type="password" value={passwords.current} /></label>
              <div className="vet-form-grid">
                <label className="vet-form-field">Nueva contraseña<input autoComplete="new-password" minLength="8" onChange={(event) => setPasswords((current) => ({ ...current, next: event.target.value }))} required type="password" value={passwords.next} /></label>
                <label className="vet-form-field">Confirmar nueva contraseña<input autoComplete="new-password" minLength="8" onChange={(event) => setPasswords((current) => ({ ...current, confirm: event.target.value }))} required type="password" value={passwords.confirm} /></label>
              </div>
              {error && <p className="vet-form-error" role="alert">{error}</p>}
              {notice && <p className="demo-notice" role="status">{notice}</p>}
              <div className="vet-soap-actions"><button className="secondary-button" type="submit"><LockKeyhole size={16} /> Cambiar contraseña</button></div>
            </form>
          </VeterinarioPanel>
        </div>
        <div className="vet-aside-column">
          <VeterinarioPanel title="Vista de perfil">
            <div className="vet-profile-card"><span className="vet-profile-avatar"><UserRound size={24} /></span><strong>{profile.nombre}</strong><span>{profile.especialidad}</span><small>Cédula {profile.cedula}</small><small>{profile.correo}</small></div>
          </VeterinarioPanel>
          <VeterinarioPanel title="Horario semanal">
            <div className="vet-profile-schedule">{professionalSchedule.slice(0, 6).map((day) => <div key={day.dia}><span>{day.dia}</span><strong>{day.horario}</strong></div>)}</div>
            <p className="muted-copy">El horario lo administra la clínica.</p>
          </VeterinarioPanel>
          
        </div>
      </div>
    </div>
  );
}
