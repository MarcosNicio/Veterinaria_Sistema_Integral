package com.veterinaria.personal.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

/** Directorio público de veterinarios para el portal del cliente (sin correo ni teléfono). */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Veterinario activo visible para los clientes")
public class VeterinarioPublicoResponseDTO {

    @Schema(description = "Identificador del perfil de personal", example = "1")
    private Integer idPersonal;

    @Schema(description = "Nombre completo", example = "Laura Zamora Ruiz")
    private String nombreCompleto;

    @Schema(description = "Iniciales para el avatar", example = "LZ")
    private String iniciales;

    @Schema(description = "Cédula profesional", example = "12345678", nullable = true)
    private String cedulaProfesional;

    @Schema(description = "Especies que atiende", example = "Perros, Gatos", nullable = true)
    private String especialidadEspecies;

    @Schema(description = "Turnos semanales configurados")
    private List<HorarioPersonalResponseDTO> horarios;

    @Schema(description = "Resumen legible de los turnos", example = "Lun, Mié: 08:00-14:00")
    private String resumenHorario;

    @Schema(description = "true si tiene al menos un turno semanal", example = "true")
    private Boolean disponibleParaCitas;
}
