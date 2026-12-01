package com.veterinaria.expediente.controller;

import com.veterinaria.expediente.dto.ExpedienteMascotaResponseDTO;
import com.veterinaria.expediente.service.ExpedienteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Historial clínico de una mascota. Lo ven el veterinario y el administrador de cualquier mascota, y el
 * cliente solo el de las suyas. El cajero no (es información clínica).
 */
@RestController
@RequestMapping("/api/expediente")
@RequiredArgsConstructor
@Tag(name = "Expediente clínico", description = "Consultas SOAP, recetas, carnet de vacunación e historial")
public class ExpedienteController {

    private final ExpedienteService expedienteService;
    private final com.veterinaria.expediente.service.ExpedienteClienteService expedienteClienteService;

    @GetMapping("/mascota/{idMascota}")
    @PreAuthorize("hasAnyRole('ADMIN', 'VETERINARIO', 'CLIENTE')")
    @Operation(summary = "Historial clínico completo de una mascota",
            description = "Datos de la mascota, antecedentes, consultas SOAP con sus recetas, carnet de vacunación "
                    + "completo y curva de peso. Un cliente solo consulta las mascotas suyas.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Historial obtenido (las listas pueden venir vacías)"),
            @ApiResponse(responseCode = "401", description = "Sin sesión"),
            @ApiResponse(responseCode = "403", description = "Rol sin permiso (cajero) o mascota de otro cliente"),
            @ApiResponse(responseCode = "404", description = "Mascota inexistente")
    })
    public ResponseEntity<ExpedienteMascotaResponseDTO> historial(@PathVariable Integer idMascota) {
        return ResponseEntity.ok(expedienteService.obtenerPorMascota(idMascota));
    }

    @GetMapping("/mis-recetas")
    @PreAuthorize("hasRole('CLIENTE')")
    @Operation(summary = "Mis recetas (todas mis mascotas)",
            description = "Recetas de las mascotas del cliente autenticado, de la más reciente a la más antigua. Filtro opcional por mascota.")
    public ResponseEntity<java.util.List<com.veterinaria.expediente.dto.ClienteExpedienteDTOs.MiReceta>> misRecetas(
            org.springframework.security.core.Authentication authentication,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer idMascota) {
        return ResponseEntity.ok(expedienteClienteService.misRecetas(authentication, idMascota));
    }

    @GetMapping("/mi-carnet")
    @PreAuthorize("hasRole('CLIENTE')")
    @Operation(summary = "Mi carnet consolidado",
            description = "Vacunas y desparasitaciones de todas mis mascotas. El estado (AL_DIA, PROXIMA, VENCIDA) solo viene en la última dosis de cada biológico de mascotas activas.")
    public ResponseEntity<java.util.List<com.veterinaria.expediente.dto.ClienteExpedienteDTOs.MiCarnet>> miCarnet(
            org.springframework.security.core.Authentication authentication,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer idMascota,
            @org.springframework.web.bind.annotation.RequestParam(required = false) com.veterinaria.expediente.entity.TipoAplicacion tipo) {
        return ResponseEntity.ok(expedienteClienteService.miCarnet(authentication, idMascota, tipo));
    }

    @GetMapping("/mis-proximas-vacunas")
    @PreAuthorize("hasRole('CLIENTE')")
    @Operation(summary = "Mis próximas vacunas y desparasitaciones",
            description = "Última dosis de cada biológico con próxima fecha, de mascotas activas, ordenadas por fecha ascendente.")
    public ResponseEntity<java.util.List<com.veterinaria.expediente.dto.ClienteExpedienteDTOs.MiCarnet>> misProximasVacunas(
            org.springframework.security.core.Authentication authentication) {
        return ResponseEntity.ok(expedienteClienteService.misProximasVacunas(authentication));
    }
}
