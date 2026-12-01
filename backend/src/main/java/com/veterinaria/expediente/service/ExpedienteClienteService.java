package com.veterinaria.expediente.service;

import com.veterinaria.auth.repository.UsuarioRepository;
import com.veterinaria.clientes.entity.Cliente;
import com.veterinaria.clientes.repository.ClienteRepository;
import com.veterinaria.common.exception.ResourceNotFoundException;
import com.veterinaria.expediente.dto.ClienteExpedienteDTOs.EstadoDosis;
import com.veterinaria.expediente.dto.ClienteExpedienteDTOs.MiCarnet;
import com.veterinaria.expediente.dto.ClienteExpedienteDTOs.MiReceta;
import com.veterinaria.expediente.entity.CarnetVacunacion;
import com.veterinaria.expediente.entity.RecetaMedica;
import com.veterinaria.expediente.entity.TipoAplicacion;
import com.veterinaria.expediente.repository.CarnetVacunacionRepository;
import com.veterinaria.expediente.repository.RecetaMedicaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Consultas consolidadas del expediente para el cliente autenticado (todas sus mascotas). */
@Service
@RequiredArgsConstructor
public class ExpedienteClienteService {

    /** Días de anticipación para marcar una dosis como PROXIMA. */
    private static final int DIAS_PROXIMA = 30;

    private final UsuarioRepository usuarioRepository;
    private final ClienteRepository clienteRepository;
    private final RecetaMedicaRepository recetaRepository;
    private final CarnetVacunacionRepository carnetRepository;

    @Transactional(readOnly = true)
    public List<MiReceta> misRecetas(Authentication auth, Integer idMascota) {
        Cliente cliente = resolverCliente(auth);
        return recetaRepository.findByConsultaMascotaClienteIdClienteOrderByFechaEmisionDescIdRecetaDesc(cliente.getIdCliente())
                .stream()
                .filter(r -> idMascota == null || r.getConsulta().getMascota().getIdMascota().equals(idMascota))
                .map(this::aMiReceta)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MiCarnet> miCarnet(Authentication auth, Integer idMascota, TipoAplicacion tipo) {
        Cliente cliente = resolverCliente(auth);
        return construirCarnet(cliente.getIdCliente()).stream()
                .filter(c -> idMascota == null || c.getIdMascota().equals(idMascota))
                .filter(c -> tipo == null || c.getTipo() == tipo)
                .toList();
    }

    /** Última dosis de cada biológico por mascota activa que tiene próxima fecha, de la más urgente a la más lejana. */
    @Transactional(readOnly = true)
    public List<MiCarnet> misProximasVacunas(Authentication auth) {
        Cliente cliente = resolverCliente(auth);
        return construirCarnet(cliente.getIdCliente()).stream()
                .filter(c -> c.getEstado() != null && c.getFechaProximaDosis() != null)
                .sorted(Comparator.comparing(MiCarnet::getFechaProximaDosis))
                .toList();
    }

    // Carnet completo del cliente; el estado se calcula solo para la última aplicación de cada (mascota, biológico)
    // de mascotas activas, porque el carnet es histórico y cada refuerzo inserta un registro nuevo.
    private List<MiCarnet> construirCarnet(Integer idCliente) {
        LocalDate hoy = LocalDate.now();
        Set<String> vistos = new HashSet<>();
        // Llega ordenado de la aplicación más reciente a la más antigua
        return carnetRepository.findByMascotaClienteIdClienteOrderByFechaAplicacionDescIdCarnetDesc(idCliente).stream()
                .map(c -> {
                    String clave = c.getMascota().getIdMascota() + "|" + c.getNombreBiologico().toLowerCase();
                    boolean esUltima = vistos.add(clave);
                    boolean evaluar = esUltima && Boolean.TRUE.equals(c.getMascota().getActivo())
                            && c.getFechaProximaDosis() != null;
                    return aMiCarnet(c, evaluar ? calcularEstado(c.getFechaProximaDosis(), hoy) : null);
                })
                .toList();
    }

    private EstadoDosis calcularEstado(LocalDate proxima, LocalDate hoy) {
        if (proxima.isBefore(hoy)) {
            return EstadoDosis.VENCIDA;
        }
        return proxima.isAfter(hoy.plusDays(DIAS_PROXIMA)) ? EstadoDosis.AL_DIA : EstadoDosis.PROXIMA;
    }

    private MiReceta aMiReceta(RecetaMedica r) {
        var mascota = r.getConsulta().getMascota();
        var vet = r.getConsulta().getVeterinario();
        return MiReceta.builder()
                .idReceta(r.getIdReceta())
                .idMascota(mascota.getIdMascota())
                .nombreMascota(mascota.getNombre())
                .especieMascota(mascota.getEspecie())
                .nombreVeterinario((vet.getNombre() + " " + vet.getApellidos()).trim())
                .fechaEmision(r.getFechaEmision())
                .medicamentosDosis(r.getMedicamentosDosis())
                .indicaciones(r.getIndicaciones())
                .archivoPdfUrl(r.getArchivoPdfUrl())
                .build();
    }

    private MiCarnet aMiCarnet(CarnetVacunacion c, EstadoDosis estado) {
        return MiCarnet.builder()
                .idCarnet(c.getIdCarnet())
                .idMascota(c.getMascota().getIdMascota())
                .nombreMascota(c.getMascota().getNombre())
                .especieMascota(c.getMascota().getEspecie())
                .tipo(c.getTipo())
                .nombreBiologico(c.getNombreBiologico())
                .lote(c.getLote())
                .fechaAplicacion(c.getFechaAplicacion())
                .fechaProximaDosis(c.getFechaProximaDosis())
                .estado(estado)
                .build();
    }

    private Cliente resolverCliente(Authentication auth) {
        return usuarioRepository.findByCorreo(auth.getName())
                .flatMap(u -> clienteRepository.findByIdUsuario(u.getIdUsuario()))
                .orElseThrow(() -> new ResourceNotFoundException("Tu cuenta no tiene un perfil de cliente asociado"));
    }
}
