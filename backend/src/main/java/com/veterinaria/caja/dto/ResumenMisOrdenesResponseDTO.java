package com.veterinaria.caja.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

// Métricas financieras del cliente calculadas en el servidor para las vistas Inicio y Mis pagos.
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Resumen de pagos del cliente autenticado")
public class ResumenMisOrdenesResponseDTO {

    @Schema(description = "Órdenes en estado PENDIENTE_COBRO", example = "1")
    private long ordenesPendientes;

    @Schema(description = "Suma del saldo pendiente de esas órdenes", example = "850.00")
    private BigDecimal saldoPendienteTotal;

    @Schema(description = "Órdenes en estado PAGADA", example = "8")
    private long ordenesPagadas;

    @Schema(description = "Total pagado durante el mes actual", example = "1240.00")
    private BigDecimal totalPagadoMesActual;
}
