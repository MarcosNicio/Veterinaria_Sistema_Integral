package com.veterinaria.clientes.service;

import com.veterinaria.common.exception.BusinessException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;

// Guarda en disco las fotografías de las mascotas y borra la anterior al reemplazarla
@Component
public class FotoMascotaStorage {

    // Prefijo público con el que el navegador pide la imagen
    public static final String PREFIJO_URL = "/uploads/mascotas/";

    // Tipos MIME aceptados y la extensión con la que se guardan
    private static final Map<String, String> EXTENSIONES = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp");

    private final Path directorio;

    public FotoMascotaStorage(@Value("${app.uploads.mascotas-dir:./uploads/mascotas}") String directorio) {
        this.directorio = Path.of(directorio).toAbsolutePath().normalize();
    }

    public Path getDirectorio() {
        return directorio;
    }

    // Valida y guarda la imagen; devuelve la URL pública relativa
    public String guardar(Integer idMascota, MultipartFile archivo) {
        if (archivo == null || archivo.isEmpty()) {
            throw new BusinessException("Debes adjuntar una imagen");
        }
        String extension = EXTENSIONES.get(archivo.getContentType());
        if (extension == null) {
            throw new BusinessException("Formato no permitido: usa JPG, PNG o WEBP");
        }
        String nombre = "mascota_" + idMascota + "_" + UUID.randomUUID() + extension;
        try {
            Files.createDirectories(directorio);
            archivo.transferTo(directorio.resolve(nombre));
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo guardar la fotografía", e);
        }
        return PREFIJO_URL + nombre;
    }

    // Borra una foto local previa; ignora URLs externas o archivos inexistentes
    public void eliminar(String fotoUrl) {
        if (fotoUrl == null || !fotoUrl.startsWith(PREFIJO_URL)) {
            return;
        }
        Path destino = directorio.resolve(fotoUrl.substring(PREFIJO_URL.length())).normalize();
        if (!destino.startsWith(directorio)) {
            return;
        }
        try {
            Files.deleteIfExists(destino);
        } catch (IOException ignorado) {
            // No bloquea la operación si el archivo no se puede borrar
        }
    }
}
