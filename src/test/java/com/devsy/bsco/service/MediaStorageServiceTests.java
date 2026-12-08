package com.devsy.bsco.service;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MediaStorageServiceTests {
	@TempDir
	Path uploadDirectory;

	@Test
	void resizesPngAndPreservesTransparency() throws Exception {
		BufferedImage source = new BufferedImage(2400, 1200, BufferedImage.TYPE_INT_ARGB);
		Graphics2D graphics = source.createGraphics();
		graphics.setColor(new Color(25, 50, 75, 120));
		graphics.fillRect(0, 0, source.getWidth(), source.getHeight());
		graphics.dispose();
		ByteArrayOutputStream original = new ByteArrayOutputStream();
		ImageIO.write(source, "png", original);
		var file = new MockMultipartFile("file", "user-name.png", "image/png", original.toByteArray());
		var service = new MediaStorageService(uploadDirectory.toString());

		String url = service.store(file);

		assertThat(url).matches("/media/[0-9a-f]{64}\\.png");
		BufferedImage stored = ImageIO.read(uploadDirectory.resolve(url.substring("/media/".length())).toFile());
		assertThat(stored.getWidth()).isEqualTo(2000);
		assertThat(stored.getHeight()).isEqualTo(1000);
		assertThat(stored.getColorModel().hasAlpha()).isTrue();
		assertThat(stored.getRGB(1000, 500) >>> 24).isEqualTo(120);
		assertThat(service.isStoredMediaUrl(url)).isTrue();
		assertThat(service.isStoredMediaUrl("https://example.com/image.png")).isFalse();
	}

	@Test
	void compressesAndResizesJpeg() throws Exception {
		BufferedImage source = new BufferedImage(2400, 1200, BufferedImage.TYPE_INT_RGB);
		Graphics2D graphics = source.createGraphics();
		graphics.setColor(Color.DARK_GRAY);
		graphics.fillRect(0, 0, source.getWidth(), source.getHeight());
		graphics.setColor(Color.ORANGE);
		graphics.fillOval(300, 100, 1800, 1000);
		graphics.dispose();
		ByteArrayOutputStream original = new ByteArrayOutputStream();
		ImageIO.write(source, "jpg", original);
		var file = new MockMultipartFile("file", "user-name.jpg", "image/jpeg", original.toByteArray());
		var service = new MediaStorageService(uploadDirectory.toString());

		String url = service.store(file);

		assertThat(url).matches("/media/[0-9a-f]{64}\\.jpg");
		BufferedImage stored = ImageIO.read(uploadDirectory.resolve(url.substring("/media/".length())).toFile());
		assertThat(stored.getWidth()).isEqualTo(2000);
		assertThat(stored.getHeight()).isEqualTo(1000);
		assertThat(Files.size(uploadDirectory.resolve(url.substring("/media/".length()))))
				.isLessThan(original.size());
	}

	@Test
	void reusesHashedPathForDuplicateImages() throws Exception {
		BufferedImage source = new BufferedImage(100, 100, BufferedImage.TYPE_INT_RGB);
		ByteArrayOutputStream original = new ByteArrayOutputStream();
		ImageIO.write(source, "jpg", original);
		var file = new MockMultipartFile("file", "same-image.jpg", "image/jpeg", original.toByteArray());
		var service = new MediaStorageService(uploadDirectory.toString());

		String firstUrl = service.store(file);
		String secondUrl = service.store(file);

		assertThat(secondUrl).isEqualTo(firstUrl);
		try (var files = Files.list(uploadDirectory)) {
			assertThat(files).hasSize(1);
		}
	}

	@Test
	void rejectsFilesLargerThanFiveMegabytes() {
		var file = new MockMultipartFile("file", "large.png", "image/png", new byte[5 * 1024 * 1024 + 1]);
		var service = new MediaStorageService(uploadDirectory.toString());

		assertThatThrownBy(() -> service.store(file))
				.isInstanceOf(ResponseStatusException.class)
				.hasMessageContaining("5 MB");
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
