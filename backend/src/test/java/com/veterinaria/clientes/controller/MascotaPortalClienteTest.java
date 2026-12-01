package com.veterinaria.clientes.controller;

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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Portal del cliente: foto de mascota, baja/reactivación por el dueño y listado con inactivas. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = "app.uploads.mascotas-dir=target/test-uploads/mascotas")
class MascotaPortalClienteTest {

    private static final String ANA = "ana.mascota.portal@correo.com";
    private static final String BETO = "beto.mascota.portal@correo.com";

    @Autowired private MockMvc mockMvc;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private ClienteRepository clienteRepository;
    @Autowired private MascotaRepository mascotaRepository;
    @Autowired private PersonalRepository personalRepository;
    @Autowired private CategoriaServicioRepository categoriaRepository;
    @Autowired private ServicioRepository servicioRepository;
    @Autowired private CitaRepository citaRepository;

    private Cliente ana;
    private Mascota rex;

    @BeforeEach
    void escenario() {
        ana = cliente(ANA, "Ana");
        cliente(BETO, "Beto");
        rex = mascotaRepository.saveAndFlush(Mascota.builder().cliente(ana).nombre("Rex").especie("Perro").sexo(SexoMascota.MACHO).esterilizado(false).activo(true).build());
    }

    @Test
    void subirFotoGuardaLaUrlYRechazaFormatosYMascotasAjenas() throws Exception {
        MockMultipartFile png = new MockMultipartFile("archivo", "rex.png", "image/png", new byte[]{1, 2, 3});
        mockMvc.perform(multipart("/api/mascotas/" + rex.getIdMascota() + "/foto").file(png).with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.fotoUrl", startsWith("/uploads/mascotas/mascota_" + rex.getIdMascota() + "_")));

        MockMultipartFile texto = new MockMultipartFile("archivo", "x.txt", "text/plain", "hola".getBytes());
        mockMvc.perform(multipart("/api/mascotas/" + rex.getIdMascota() + "/foto").file(texto).with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isBadRequest());
        MockMultipartFile vacio = new MockMultipartFile("archivo", "v.png", "image/png", new byte[0]);
        mockMvc.perform(multipart("/api/mascotas/" + rex.getIdMascota() + "/foto").file(vacio).with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isBadRequest());
        mockMvc.perform(multipart("/api/mascotas/" + rex.getIdMascota() + "/foto").file(png).with(user(BETO).roles("CLIENTE")))
                .andExpect(status().isForbidden());
    }

    @Test
    void elDuenoDaDeBajaYReactivaPeroNoUnExtranoNiConCitasPendientes() throws Exception {
        mockMvc.perform(patch("/api/mascotas/" + rex.getIdMascota() + "/desactivar").with(user(BETO).roles("CLIENTE"))).andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/mascotas/" + rex.getIdMascota() + "/desactivar").with(user(ANA).roles("CLIENTE"))).andExpect(status().isNoContent());

        // Por omisión solo activas; con incluirInactivas aparece
        mockMvc.perform(get("/api/mascotas/cliente/" + ana.getIdCliente()).with(user(ANA).roles("CLIENTE"))).andExpect(jsonPath("$", hasSize(0)));
        mockMvc.perform(get("/api/mascotas/cliente/" + ana.getIdCliente()).param("incluirInactivas", "true").with(user(ANA).roles("CLIENTE")))
                .andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].activo").value(false));

        mockMvc.perform(patch("/api/mascotas/" + rex.getIdMascota() + "/reactivar").with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.activo").value(true));

        guardarCitaPendiente();
        mockMvc.perform(patch("/api/mascotas/" + rex.getIdMascota() + "/desactivar").with(user(ANA).roles("CLIENTE"))).andExpect(status().isConflict());
    }

    private void guardarCitaPendiente() {
        Usuario uv = usuarioRepository.saveAndFlush(Usuario.builder().correo("vet.mascota.portal@veterinaria.com").passwordHash("x").rol(Rol.VETERINARIO).activo(true).build());
        Personal vet = personalRepository.saveAndFlush(Personal.builder().usuario(uv).nombre("Laura").apellidos("Zamora").telefono("5550004444").cedulaProfesional("CED-MP-1").build());
        Servicio servicio = servicioRepository.saveAndFlush(Servicio.builder().categoria(categoriaRepository.findByNombreIgnoreCase("Consulta General").orElseThrow())
                .nombre("Consulta Mascota Portal").duracionMinutos(30).precioBase(new BigDecimal("300.00")).activo(true).build());
        citaRepository.saveAndFlush(Cita.builder().mascota(rex).servicio(servicio).veterinario(vet)
                .fechaHoraInicio(LocalDate.of(2033, 9, 1).atTime(10, 0)).fechaHoraFin(LocalDate.of(2033, 9, 1).atTime(10, 30))
                .costoEstimado(new BigDecimal("300.00")).estado(EstadoCita.PENDIENTE).build());
    }

    private Cliente cliente(String correo, String nombre) {
        Usuario u = usuarioRepository.saveAndFlush(Usuario.builder().correo(correo).passwordHash("x").rol(Rol.CLIENTE).activo(true).build());
        return clienteRepository.saveAndFlush(Cliente.builder().idUsuario(u.getIdUsuario()).nombre(nombre).apellidos("Prueba").telefono("5550005555").build());
    }
}
