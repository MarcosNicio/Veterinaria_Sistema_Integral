package com.veterinaria.caja.controller;

import com.jayway.jsonpath.JsonPath;
import com.veterinaria.auth.entity.Rol;
import com.veterinaria.auth.entity.Usuario;
import com.veterinaria.auth.repository.UsuarioRepository;
import com.veterinaria.clientes.entity.Cliente;
import com.veterinaria.clientes.repository.ClienteRepository;
import com.veterinaria.inventario.entity.InventarioProducto;
import com.veterinaria.inventario.entity.TipoProducto;
import com.veterinaria.inventario.repository.InventarioProductoRepository;
import com.veterinaria.personal.entity.Personal;
import com.veterinaria.personal.repository.PersonalRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Portal del cliente en caja: folio y concepto, filtros, resumen y pago en línea simulado. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = "app.caja.tasa-iva=0.16")
class CajaPortalClienteTest {

    private static final String ANA = "ana.portal.caja@correo.com";
    private static final String BETO = "beto.portal.caja@correo.com";
    private static final String CAJERO = "cajero.portal.caja@veterinaria.com";

    @Autowired private MockMvc mockMvc;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private ClienteRepository clienteRepository;
    @Autowired private PersonalRepository personalRepository;
    @Autowired private InventarioProductoRepository productoRepository;

    private Cliente ana;
    private InventarioProducto producto;

    @BeforeEach
    void escenario() {
        ana = cliente(ANA, "Ana");
        cliente(BETO, "Beto");
        Usuario u = usuarioRepository.saveAndFlush(Usuario.builder().correo(CAJERO).passwordHash("x").rol(Rol.CAJERO).activo(true).build());
        personalRepository.saveAndFlush(Personal.builder().usuario(u).nombre("Carlos").apellidos("Mendez").telefono("5550000000").build());
        producto = productoRepository.saveAndFlush(InventarioProducto.builder().sku("SKU-PORTAL-01").nombre("Alimento Portal").tipo(TipoProducto.TIENDA)
                .unidadMedida("bolsa").precioUnitario(new BigDecimal("200.00")).stockActual(10).stockMinimo(1).activo(true).build());
    }

    @Test
    void misOrdenesTraeFolioConceptoYFiltraPorEstadoYBusqueda() throws Exception {
        int id = crearOrdenDeAna();
        String folio = String.format("ORD-%04d", id);

        mockMvc.perform(get("/api/caja/mis-ordenes").with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigoOrden").value(folio))
                .andExpect(jsonPath("$[0].concepto").value("Alimento Portal"));
        mockMvc.perform(get("/api/caja/mis-ordenes").param("estado", "PAGADA").with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
        mockMvc.perform(get("/api/caja/mis-ordenes").param("busqueda", folio.toLowerCase()).with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)));
        mockMvc.perform(get("/api/caja/mis-ordenes").with(user(BETO).roles("CLIENTE")))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void resumenCalculaPendientesYSaldo() throws Exception {
        crearOrdenDeAna();
        mockMvc.perform(get("/api/caja/mis-ordenes/resumen").with(user(ANA).roles("CLIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ordenesPendientes").value(1))
                .andExpect(jsonPath("$.saldoPendienteTotal").value(232.00))
                .andExpect(jsonPath("$.ordenesPagadas").value(0))
                .andExpect(jsonPath("$.totalPagadoMesActual").value(0));
        mockMvc.perform(get("/api/caja/mis-ordenes/resumen").with(user(CAJERO).roles("CAJERO"))).andExpect(status().isForbidden());
    }

    @Test
    void pagoEnLineaLiquidaLaOrdenSinCajeroYConReferenciaOnline() throws Exception {
        int id = crearOrdenDeAna();
        pagar(id, ANA, "232.00").andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PAGADA"))
                .andExpect(jsonPath("$.pagos[0].metodoPago").value("TARJETA"))
                .andExpect(jsonPath("$.pagos[0].referenciaPago", startsWith("ONLINE-TARJETA-4242-")));

        // El corte diario separa el cobro en línea de la terminal física
        mockMvc.perform(get("/api/caja/resumen-diario").with(user(CAJERO).roles("CAJERO")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tarjetaEnLinea").value(org.hamcrest.Matchers.greaterThanOrEqualTo(232.0)));
        // Ya no se puede pagar otra vez
        pagar(id, ANA, "232.00").andExpect(status().isConflict());
    }

    @Test
    void pagoEnLineaRechazaMontoDistintoAlSaldoYOrdenesAjenas() throws Exception {
        int id = crearOrdenDeAna();
        pagar(id, ANA, "100.00").andExpect(status().isConflict());
        pagar(id, BETO, "232.00").andExpect(status().isForbidden());
        pagar(id, CAJERO, "232.00", "CAJERO").andExpect(status().isForbidden());
        mockMvc.perform(post("/api/caja/ordenes/" + id + "/pagar-en-linea").with(user(ANA).roles("CLIENTE"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"montoConfirmado\":232.00,\"ultimos4Digitos\":\"12\",\"nombreTitular\":\"Ana\"}"))
                .andExpect(status().isBadRequest());
    }

    private org.springframework.test.web.servlet.ResultActions pagar(int id, String correo, String monto) throws Exception {
        return pagar(id, correo, monto, "CLIENTE");
    }

    private org.springframework.test.web.servlet.ResultActions pagar(int id, String correo, String monto, String rol) throws Exception {
        return mockMvc.perform(post("/api/caja/ordenes/" + id + "/pagar-en-linea").with(user(correo).roles(rol))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"montoConfirmado\":" + monto + ",\"ultimos4Digitos\":\"4242\",\"nombreTitular\":\"Ana Lopez\"}"));
    }

    private int crearOrdenDeAna() throws Exception {
        String json = mockMvc.perform(post("/api/caja/ordenes").with(user(CAJERO).roles("CAJERO")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"idCliente\":" + ana.getIdCliente() + ",\"items\":[{\"idProducto\":" + producto.getIdProducto() + ",\"cantidad\":1}]}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.idOrden");
    }

    private Cliente cliente(String correo, String nombre) {
        Usuario u = usuarioRepository.saveAndFlush(Usuario.builder().correo(correo).passwordHash("x").rol(Rol.CLIENTE).activo(true).build());
        return clienteRepository.saveAndFlush(Cliente.builder().idUsuario(u.getIdUsuario()).nombre(nombre).apellidos("Prueba").telefono("5550001111").build());
    }
}
