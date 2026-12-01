package com.veterinaria.auth.controller;

import com.veterinaria.auth.entity.Rol;
import com.veterinaria.auth.entity.Usuario;
import com.veterinaria.auth.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Comprueba {@code PATCH /api/auth/cambiar-password} de punta a punta. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthCambiarPasswordTest {

    private static final String CORREO = "cambio.password@veterinaria.com";
    private static final String ACTUAL = "ClaveActual123";
    private static final String NUEVA = "ClaveNueva456";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UsuarioRepository usuarioRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void crearUsuario() {
        usuarioRepository.save(Usuario.builder().correo(CORREO).passwordHash(passwordEncoder.encode(ACTUAL))
                .rol(Rol.CLIENTE).activo(true).build());
    }

    @Test
    void cambiaLaContrasenaYElLoginNuevoFunciona() throws Exception {
        String token = token(ACTUAL);
        mockMvc.perform(cambio(token, ACTUAL, NUEVA)).andExpect(status().isNoContent());

        assertThat(passwordEncoder.matches(NUEVA,
                usuarioRepository.findByCorreo(CORREO).orElseThrow().getPasswordHash())).isTrue();
        mockMvc.perform(login(NUEVA)).andExpect(status().isOk());
        mockMvc.perform(login(ACTUAL)).andExpect(status().isUnauthorized());
    }

    @Test
    void rechazaContrasenaActualIncorrecta() throws Exception {
        mockMvc.perform(cambio(token(ACTUAL), "Equivocada1", NUEVA)).andExpect(status().isUnauthorized());
    }

    @Test
    void rechazaNuevaContrasenaSinNumeroOIgualALaActual() throws Exception {
        String token = token(ACTUAL);
        mockMvc.perform(cambio(token, ACTUAL, "soloLetrasAqui")).andExpect(status().isBadRequest());
        mockMvc.perform(cambio(token, ACTUAL, ACTUAL)).andExpect(status().isBadRequest());
    }

    @Test
    void sinTokenResponde401() throws Exception {
        mockMvc.perform(patch("/api/auth/cambiar-password").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passwordActual\":\"" + ACTUAL + "\",\"nuevaPassword\":\"" + NUEVA + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    private org.springframework.test.web.servlet.RequestBuilder cambio(String token, String actual, String nueva) {
        return patch("/api/auth/cambiar-password").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"passwordActual\":\"" + actual + "\",\"nuevaPassword\":\"" + nueva + "\"}");
    }

    private org.springframework.test.web.servlet.RequestBuilder login(String password) {
        return post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"" + CORREO + "\",\"password\":\"" + password + "\"}");
    }

    private String token(String password) throws Exception {
        MvcResult r = mockMvc.perform(login(password)).andExpect(status().isOk()).andReturn();
        String cuerpo = r.getResponse().getContentAsString();
        int inicio = cuerpo.indexOf("\"token\":\"") + 9;
        return cuerpo.substring(inicio, cuerpo.indexOf('"', inicio));
    }
}
