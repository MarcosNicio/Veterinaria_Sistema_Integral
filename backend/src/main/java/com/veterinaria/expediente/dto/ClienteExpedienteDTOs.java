package com.veterinaria.expediente.dto;

import com.veterinaria.expediente.entity.TipoAplicacion;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** Respuestas consolidadas del expediente para el portal del cliente (una sola petición para todas sus mascotas). */
public final class ClienteExpedienteDTOs {

    private ClienteExpedienteDTOs() {
    }

    /** Estado calculado de una dosis según su fecha de próxima aplicación. */
    public enum EstadoDosis { VENCIDA, PROXIMA, AL_DIA }

    /** Receta médica con la mascota y el médico ya resueltos. */
    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MiReceta {
        private Integer idReceta;
        private Integer idMascota;
        private String nombreMascota;
        private String especieMascota;
        private String nombreVeterinario;
        private LocalDateTime fechaEmision;
        private String medicamentosDosis;
        private String indicaciones;
        private String archivoPdfUrl;
    }

    /** Renglón del carnet; {@code estado} solo viene en la última aplicación de cada biológico por mascota. */
    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MiCarnet {
        private Integer idCarnet;
        private Integer idMascota;
        private String nombreMascota;
        private String especieMascota;
        private TipoAplicacion tipo;
        private String nombreBiologico;
        private String lote;
        private LocalDate fechaAplicacion;
        private LocalDate fechaProximaDosis;
        private EstadoDosis estado;
    }
}
