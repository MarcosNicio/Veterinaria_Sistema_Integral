package com.veterinaria.common.config;

import com.veterinaria.clientes.service.FotoMascotaStorage;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Expone la carpeta de fotos de mascotas como recurso estático
@Configuration
@RequiredArgsConstructor
public class UploadsWebConfig implements WebMvcConfigurer {

    private final FotoMascotaStorage fotoMascotaStorage;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler(FotoMascotaStorage.PREFIJO_URL + "**")
                .addResourceLocations(fotoMascotaStorage.getDirectorio().toUri().toString());
    }
}
