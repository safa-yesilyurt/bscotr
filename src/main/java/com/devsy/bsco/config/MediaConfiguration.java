package com.devsy.bsco.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

@Configuration
public class MediaConfiguration implements WebMvcConfigurer {
	private final String mediaLocation;

	public MediaConfiguration(@Value("${app.media.upload-dir:uploads}") String uploadDirectory) {
		String location = Path.of(uploadDirectory).toAbsolutePath().normalize().toUri().toString();
		this.mediaLocation = location.endsWith("/") ? location : location + "/";
	}

	@Override
	public void addResourceHandlers(ResourceHandlerRegistry registry) {
		registry.addResourceHandler("/media/**")
				.addResourceLocations(mediaLocation)
				.setCachePeriod(604800);
	}
}
