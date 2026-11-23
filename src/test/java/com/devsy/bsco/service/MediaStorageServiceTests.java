package com.devsy.bsco.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MediaStorageServiceTests {
	@TempDir
	Path uploadDirectory;

	@Test
	void storesSignatureValidatedPngWithGeneratedName() throws Exception {
		byte[] pngSignature = {
				(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
		};
		var file = new MockMultipartFile("file", "user-name.png", "image/png", pngSignature);
		var service = new MediaStorageService(uploadDirectory.toString());

		String url = service.store(file);

		assertThat(url).matches("/media/[0-9a-f-]{36}\\.png");
		assertThat(Files.readAllBytes(uploadDirectory.resolve(url.substring("/media/".length()))))
				.containsExactly(pngSignature);
		assertThat(service.isStoredMediaUrl(url)).isTrue();
		assertThat(service.isStoredMediaUrl("https://example.com/image.png")).isFalse();
	}

	@Test
	void rejectsFilesWithoutAnAllowedImageSignature() {
		var file = new MockMultipartFile("file", "fake.png", "image/png", "not an image".getBytes());
		var service = new MediaStorageService(uploadDirectory.toString());

		assertThatThrownBy(() -> service.store(file))
				.isInstanceOf(ResponseStatusException.class)
				.hasMessageContaining("Only valid");
	}
}
