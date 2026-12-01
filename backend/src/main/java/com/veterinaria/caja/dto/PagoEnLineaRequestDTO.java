package com.veterinaria.caja.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

// Datos del pago en línea simulado. Nunca se recibe ni se guarda el número completo de tarjeta ni el CVV.
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Pago en línea simulado de una orden pendiente")
public class PagoEnLineaRequestDTO {

    @NotNull(message = "El monto confirmado es obligatorio")
    @DecimalMin(value = "0.01", message = "El monto confirmado debe ser mayor a 0")
    @Digits(integer = 8, fraction = 2, message = "El monto debe tener hasta 8 dígitos enteros y 2 decimales")
    @Schema(description = "Monto que el cliente vio en pantalla; debe coincidir con el saldo pendiente actual", example = "850.00")
    private BigDecimal montoConfirmado;

    @NotBlank(message = "Los últimos 4 dígitos de la tarjeta son obligatorios")
    @Pattern(regexp = "^\\d{4}$", message = "Indica exactamente los últimos 4 dígitos")
    @Schema(description = "Últimos 4 dígitos de la tarjeta de prueba", example = "4242")
    private String ultimos4Digitos;

    @NotBlank(message = "El nombre del titular es obligatorio")
    @Size(max = 80, message = "El nombre del titular no puede exceder 80 caracteres")
    @Schema(description = "Nombre del titular", example = "Ana García")
    private String nombreTitular;
}
