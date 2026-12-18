package com.devsy.bsco.service;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;
import java.util.regex.Pattern;

@Service
@Slf4j
public class MediaStorageService {
	private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;
	private static final long MAX_IMAGE_PIXELS = 100_000_000L;
	private static final int MAX_IMAGE_DIMENSION = 2000;
	private static final float JPEG_QUALITY = 0.82f;
	private static final Pattern MEDIA_URL =
			Pattern.compile("^/media/(?:[0-9a-f-]{36}|[0-9a-f]{64})\\.(?:jpg|png|gif|webp)$",
					Pattern.CASE_INSENSITIVE);

	private final Path uploadDirectory;

	public MediaStorageService(@Value("${app.media.upload-dir:uploads}") String uploadDirectory) {
		this.uploadDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize();
		try {
			Files.createDirectories(this.uploadDirectory);
		} catch (IOException exception) {
			throw new IllegalStateException("Could not initialize media upload directory.", exception);
		}
	}

	public String store(MultipartFile file) {
		if (file == null || file.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select an image to upload.");
		}

		if (file.getSize() > MAX_FILE_SIZE) {
			throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Images must be 5 MB or smaller.");
		}

		try {
			byte[] bytes = file.getBytes();
			String extension = imageExtension(bytes);
			if (extension == null) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Only valid JPEG, PNG, GIF, and WebP images can be uploaded.");
			}
			bytes = compressImage(bytes, extension);
			String filename = sha256(bytes) + extension;
			Path destination = uploadDirectory.resolve(filename).normalize();
			if (!destination.getParent().equals(uploadDirectory)) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid upload filename.");
			}
			Files.write(destination, bytes);
			return "/media/" + filename;
		} catch (IOException exception) {
			log.error("Could not store uploaded image.", exception);
			throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Image upload failed.");
		}
	}

	private String sha256(byte[] bytes) {
		try {
			return java.util.HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 is not available.", exception);
		}
	}

	private byte[] compressImage(byte[] bytes, String extension) throws IOException {
		if (".gif".equals(extension) || ".webp".equals(extension)) {
			return bytes;
		}

		BufferedImage image;
		int width;
		int height;
		try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
			if (input == null) {
				throw invalidImage();
			}
			Iterator<javax.imageio.ImageReader> readers = ImageIO.getImageReaders(input);
			if (!readers.hasNext()) {
				throw invalidImage();
			}
			ImageReader reader = readers.next();
			try {
				reader.setInput(input, true, true);
				width = reader.getWidth(0);
				height = reader.getHeight(0);
				if (width <= 0 || height <= 0 || (long) width * height > MAX_IMAGE_PIXELS) {
					throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
							"Image dimensions must not exceed 100 megapixels.");
				}
				int subsampling = Math.max(1, Math.max(width, height) / MAX_IMAGE_DIMENSION);
				ImageReadParam parameters = reader.getDefaultReadParam();
				parameters.setSourceSubsampling(subsampling, subsampling, 0, 0);
				image = reader.read(0, parameters);
				if (image == null) {
					throw invalidImage();
				}
				width = image.getWidth();
				height = image.getHeight();
			} catch (IOException exception) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read the uploaded image.", exception);
			} finally {
				reader.dispose();
			}
		}

		double scale = Math.min(1.0, (double) MAX_IMAGE_DIMENSION / Math.max(width, height));
		int scaledWidth = Math.max(1, (int) Math.round(width * scale));
		int scaledHeight = Math.max(1, (int) Math.round(height * scale));
		BufferedImage processed = image;
		if (scaledWidth != width || scaledHeight != height) {
			int type = ".png".equals(extension) && image.getColorModel().hasAlpha()
					? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;
			processed = new BufferedImage(scaledWidth, scaledHeight, type);
			Graphics2D graphics = processed.createGraphics();
			try {
				if (type == BufferedImage.TYPE_INT_RGB) {
					graphics.setColor(Color.WHITE);
					graphics.fillRect(0, 0, scaledWidth, scaledHeight);
				}
				graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION,
						RenderingHints.VALUE_INTERPOLATION_BICUBIC);
				graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
				graphics.drawImage(image, 0, 0, scaledWidth, scaledHeight, null);
			} finally {
				graphics.dispose();
			}
		}

		ByteArrayOutputStream output = new ByteArrayOutputStream();
		if (".jpg".equals(extension)) {
			writeJpeg(processed, output);
		} else if (!ImageIO.write(processed, "png", output)) {
			throw new IOException("No PNG image writer is available.");
		}
		byte[] compressed = output.toByteArray();
		return scaledWidth == width && scaledHeight == height && compressed.length >= bytes.length
				? bytes : compressed;
	}

	private void writeJpeg(BufferedImage image, ByteArrayOutputStream output) throws IOException {
		Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
		if (!writers.hasNext()) {
			throw new IOException("No JPEG image writer is available.");
		}
		ImageWriter writer = writers.next();
		try (ImageOutputStream imageOutput = ImageIO.createImageOutputStream(output)) {
			writer.setOutput(imageOutput);
			ImageWriteParam parameters = writer.getDefaultWriteParam();
			if (parameters.canWriteCompressed()) {
				parameters.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
				parameters.setCompressionQuality(JPEG_QUALITY);
			}
			writer.write(null, new IIOImage(image, null, null), parameters);
		} finally {
			writer.dispose();
		}
	}

	private ResponseStatusException invalidImage() {
		return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read the uploaded image.");
	}

	public boolean isStoredMediaUrl(String url) {
		if (url == null || !MEDIA_URL.matcher(url).matches()) {
			return false;
		}
		Path file = uploadDirectory.resolve(url.substring("/media/".length())).normalize();
		return file.getParent().equals(uploadDirectory) && Files.isRegularFile(file);
	}

	private String imageExtension(byte[] bytes) {
		if (startsWith(bytes, 0xFF, 0xD8, 0xFF)) return ".jpg";
		if (startsWith(bytes, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) return ".png";
		if (startsWithAscii(bytes, "GIF87a") || startsWithAscii(bytes, "GIF89a")) return ".gif";
		if (bytes.length >= 12
				&& startsWithAscii(bytes, "RIFF")
				&& startsWithAscii(bytes, 8, "WEBP")) return ".webp";
		return null;
	}

	private boolean startsWith(byte[] bytes, int... signature) {
		if (bytes.length < signature.length) return false;
		for (int i = 0; i < signature.length; i++) {
			if ((bytes[i] & 0xFF) != signature[i]) return false;
		}
		return true;
	}

	private boolean startsWithAscii(byte[] bytes, String signature) {
		return startsWithAscii(bytes, 0, signature);
	}

	private boolean startsWithAscii(byte[] bytes, int offset, String signature) {
		if (bytes.length < offset + signature.length()) return false;
		for (int i = 0; i < signature.length(); i++) {
			if (bytes[offset + i] != (byte) signature.charAt(i)) return false;
		}
		return true;
	}
}
