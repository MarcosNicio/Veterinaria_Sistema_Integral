package com.veterinaria.expediente.controller;

import com.veterinaria.agenda.entity.Cita;
import com.veterinaria.agenda.entity.EstadoCita;
import com.veterinaria.agenda.repository.CitaRepository;
import com.veterinaria.auth.entity.Rol;
import com.veterinaria.auth.entity.Usuario;
import com.veterinaria.auth.repository.UsuarioRepository;
import com.veterinaria.clientes.entity.Cliente;
import com.veterinaria.clientes.entity.Mascota;
import com.veterinaria.clientes.entity.SexoMascota;
import com.veterinaria.clientes.repository.ClienteRepository;
import com.veterinaria.clientes.repository.MascotaRepository;
import com.veterinaria.expediente.entity.CarnetVacunacion;
import com.veterinaria.expediente.entity.ConsultaSoap;
import com.veterinaria.expediente.entity.RecetaMedica;
import com.veterinaria.expediente.entity.TipoAplicacion;
import com.veterinaria.expediente.repository.CarnetVacunacionRepository;
import com.veterinaria.expediente.repository.ConsultaSoapRepository;
import com.veterinaria.expediente.repository.RecetaMedicaRepository;
import com.veterinaria.personal.entity.Personal;
import com.veterinaria.personal.repository.PersonalRepository;
import com.veterinaria.servicios.entity.Servicio;
import com.veterinaria.servicios.repository.CategoriaServicioRepository;
import com.veterinaria.servicios.repository.ServicioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Consultas consolidadas del expediente para el cliente: recetas, carnet y próximas vacunas. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ExpedienteClienteTest {

    private static final String ANA = "ana.exp.cliente@correo.com";
    private static final String BETO = "beto.exp.cliente@correo.com";

    @Autowired private MockMvc mockMvc;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private ClienteRepository clienteRepository;
    @Autowired private MascotaRepository mascotaRepository;
    @Autowired private PersonalRepository personalRepository;
    @Autowired private CategoriaServicioRepository categoriaRepository;
    @Autowired private ServicioRepository servicioRepository;
    @Autowired private CitaRepository citaRepository;
    @Autowired private ConsultaSoapRepository consultaRepository;
    @Autowired private RecetaMedicaRepository recetaRepository;
    @Autowired private CarnetVacunacionRepository carnetRepository;

    private Mascota rex;

    @BeforeEach
    void escenario() {
        Cliente ana = cliente(ANA, "Ana");
        cliente(BETO, "Beto");
        rex = mascota(ana, "Rex", true);
        Mascota inactiva = mascota(ana, "Vieja", false);

        Usuario uv = usuarioRepository.saveAndFlush(Usuario.builder().correo("vet.exp.cliente@veterinaria.com").passwordHash("x").rol(Rol.VETERINARIO).activo(true).build());
        Personal vet = personalRepository.saveAndFlush(Personal.builder().usuario(uv).nombre("Laura").apellidos("Zamora").telefono("5550002222").cedulaProfesional("CED-EXP-1").build());
        Servicio servicio = servicioRepository.saveAndFlush(Servicio.builder().categoria(categoriaRepository.findByNombreIgnoreCase("Consulta General").orElseThrow())
                .nombre("Consulta Exp Cliente").duracionMinutos(30).precioBase(new BigDecimal("300.00")).activo(true).build());
        Cita cita = citaRepository.saveAndFlush(Cita.builder().mascota(rex).servicio(servicio).veterinario(vet)
                .fechaHoraInicio(LocalDate.of(2033, 8, 15).atTime(10, 0)).fechaHoraFin(LocalDate.of(2033, 8, 15).atTime(10, 30))
                .costoEstimado(new BigDecimal("300.00")).estado(EstadoCita.COMPLETADA).build());
        ConsultaSoap consulta = consultaRepository.saveAndFlush(ConsultaSoap.builder().cita(cita).mascota(rex).veterinario(vet)
                .fechaConsulta(LocalDateTime.now()).motivoConsulta("Revision").diagnostico("Sano").build());
        recetaRepository.saveAndFlush(RecetaMedica.builder().consulta(consulta).medicamentosDosis("Vitaminas cada 24h").indicaciones(null)
                .fechaEmision(LocalDateTime.now()).build());

        // Rabia: refuerzo viejo ya reforzado + dosis vigente próxima; Parvovirus: vencida; Inactiva: nunca se evalúa
        carnet(rex, "Rabia", LocalDate.now().minusYears(2), LocalDate.now().minusYears(1));
        carnet(rex, "Rabia", LocalDate.now().minusDays(335), LocalDate.now().plusDays(10));
        carnet(rex, "Parvovirus", LocalDate.now().minusDays(400), LocalDate.now().minusDays(5));
        carnet(inactiva, "Rabia", LocalDate.now().minusDays(300), LocalDate.now().plusDays(60));
    }

    @Test
    void misRecetasListaLasDeSusMascotasYFiltraPorMascota() throws Exception {
        mockMvc.perform(get("/api/expediente/mis-recetas").with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nombreMascota").value("Rex"))
                .andExpect(jsonPath("$[0].nombreVeterinario").value("Laura Zamora"))
                .andExpect(jsonPath("$[0].indicaciones").doesNotExist());
        mockMvc.perform(get("/api/expediente/mis-recetas").param("idMascota", String.valueOf(rex.getIdMascota() + 999999)).with(user(ANA).roles("CLIENTE")))
                .andExpect(jsonPath("$", hasSize(0)));
        mockMvc.perform(get("/api/expediente/mis-recetas").with(user(BETO).roles("CLIENTE"))).andExpect(jsonPath("$", hasSize(0)));
        mockMvc.perform(get("/api/expediente/mis-recetas").with(user("vet@x.com").roles("VETERINARIO"))).andExpect(status().isForbidden());
    }

    @Test
    void miCarnetCalculaElEstadoSoloEnLaUltimaDosisDeMascotasActivas() throws Exception {
        mockMvc.perform(get("/api/expediente/mi-carnet").with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[?(@.nombreBiologico=='Rabia' && @.nombreMascota=='Rex' && @.estado=='PROXIMA')]", hasSize(1)))
                .andExpect(jsonPath("$[?(@.nombreBiologico=='Parvovirus')].estado").value("VENCIDA"))
                .andExpect(jsonPath("$[?(@.nombreMascota=='Vieja')].estado").value(org.hamcrest.Matchers.contains((Object) null)));
        mockMvc.perform(get("/api/expediente/mi-carnet").param("tipo", "DESPARASITACION").with(user(ANA).roles("CLIENTE")))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void proximasVacunasOrdenaPorFechaYExcluyeHistoricoEInactivas() throws Exception {
        mockMvc.perform(get("/api/expediente/mis-proximas-vacunas").with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nombreBiologico").value("Parvovirus"))
                .andExpect(jsonPath("$[0].estado").value("VENCIDA"))
                .andExpect(jsonPath("$[1].nombreBiologico").value("Rabia"))
                .andExpect(jsonPath("$[1].estado").value("PROXIMA"));
    }

    private void carnet(Mascota m, String biologico, LocalDate aplicada, LocalDate proxima) {
        carnetRepository.saveAndFlush(CarnetVacunacion.builder().mascota(m).tipo(TipoAplicacion.VACUNA).nombreBiologico(biologico)
                .fechaAplicacion(aplicada).fechaProximaDosis(proxima).build());
    }

    private Mascota mascota(Cliente c, String nombre, boolean activa) {
        return mascotaRepository.saveAndFlush(Mascota.builder().cliente(c).nombre(nombre).especie("Perro").sexo(SexoMascota.MACHO).esterilizado(false).activo(activa).build());
    }

    private Cliente cliente(String correo, String nombre) {
        Usuario u = usuarioRepository.saveAndFlush(Usuario.builder().correo(correo).passwordHash("x").rol(Rol.CLIENTE).activo(true).build());
        return clienteRepository.saveAndFlush(Cliente.builder().idUsuario(u.getIdUsuario()).nombre(nombre).apellidos("Prueba").telefono("5550003333").build());
    }
}
