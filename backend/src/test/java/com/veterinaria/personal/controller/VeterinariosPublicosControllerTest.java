package com.veterinaria.personal.controller;

import com.veterinaria.auth.entity.Rol;
import com.veterinaria.auth.entity.Usuario;
import com.veterinaria.auth.repository.UsuarioRepository;
import com.veterinaria.personal.entity.HorarioPersonal;
import com.veterinaria.personal.entity.Personal;
import com.veterinaria.personal.repository.HorarioPersonalRepository;
import com.veterinaria.personal.repository.PersonalRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Directorio público de veterinarios ({@code GET /api/personal/veterinarios}). */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class VeterinariosPublicosControllerTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UsuarioRepository usuarioRepository;
    @Autowired
    private PersonalRepository personalRepository;
    @Autowired
    private HorarioPersonalRepository horarioRepository;

    @BeforeEach
    void datos() {
        Personal conTurno = guardar("vet.publico.a@veterinaria.com", Rol.VETERINARIO, true, "Aurora", "Publica");
        horarioRepository.save(HorarioPersonal.builder().personal(conTurno).diaSemana(1)
                .horaInicio(LocalTime.of(8, 0)).horaFin(LocalTime.of(14, 0)).build());
        guardar("vet.publico.b@veterinaria.com", Rol.VETERINARIO, true, "Beto", "SinTurno");
        guardar("vet.publico.c@veterinaria.com", Rol.VETERINARIO, false, "Carla", "Inactiva");
        guardar("caja.publico@veterinaria.com", Rol.CAJERO, true, "Dario", "Cajero");
    }

    @Test
    @WithMockUser(roles = "CLIENTE")
    void clienteVeSoloVeterinariosActivosSinDatosDeContacto() throws Exception {
        mockMvc.perform(get("/api/personal/veterinarios"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].nombreCompleto", hasItem("Aurora Publica")))
                .andExpect(jsonPath("$[*].nombreCompleto", hasItem("Beto SinTurno")))
                .andExpect(jsonPath("$[*].nombreCompleto", not(hasItem("Carla Inactiva"))))
                .andExpect(jsonPath("$[*].nombreCompleto", not(hasItem("Dario Cajero"))))
                .andExpect(jsonPath("$[0].correo").doesNotExist())
                .andExpect(jsonPath("$[0].telefono").doesNotExist());
    }

    @Test
    @WithMockUser(roles = "CLIENTE")
    void marcaDisponibilidadSegunTurnos() throws Exception {
        mockMvc.perform(get("/api/personal/veterinarios"))
                .andExpect(jsonPath("$[?(@.nombreCompleto == 'Aurora Publica')].disponibleParaCitas").value(true))
                .andExpect(jsonPath("$[?(@.nombreCompleto == 'Aurora Publica')].iniciales").value("AP"))
                .andExpect(jsonPath("$[?(@.nombreCompleto == 'Beto SinTurno')].disponibleParaCitas").value(false));
    }

    @Test
    void sinTokenResponde401() throws Exception {
        mockMvc.perform(get("/api/personal/veterinarios")).andExpect(status().isUnauthorized());
    }

    private Personal guardar(String correo, Rol rol, boolean activo, String nombre, String apellidos) {
        Usuario usuario = usuarioRepository.save(Usuario.builder().correo(correo).passwordHash("x").rol(rol)
                .activo(activo).build());
        return personalRepository.save(Personal.builder().usuario(usuario).nombre(nombre).apellidos(apellidos)
                .telefono("5551112222").cedulaProfesional(rol == Rol.VETERINARIO ? "CED-9" : null).build());
    }
}
