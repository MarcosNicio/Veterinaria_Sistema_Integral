package com.veterinaria.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

/** Datos para cambiar la contraseña de la cuenta autenticada. */
@Getter
@Setter
@NoArgsConstructor
@ToString
public class CambiarPasswordRequest {

    @NotBlank(message = "La contraseña actual es obligatoria")
    @ToString.Exclude
    @Schema(description = "Contraseña vigente", example = "MiClave123")
    private String passwordActual;

    @NotBlank(message = "La nueva contraseña es obligatoria")
    @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
    @Pattern(regexp = "^(?=.*\\p{L})(?=.*\\d).*$",
            message = "La contraseña debe incluir al menos una letra y un número")
    @ToString.Exclude
    @Schema(description = "Nueva contraseña: de 8 a 72 caracteres, con al menos una letra y un número", example = "NuevaClave456")
    private String nuevaPassword;
}
