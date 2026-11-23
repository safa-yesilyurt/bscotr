package com.devsy.bsco.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@Slf4j
public class MediaStorageService {
	private static final long MAX_FILE_SIZE = 10L * 1024 * 1024;
	private static final Pattern MEDIA_URL =
			Pattern.compile("^/media/[0-9a-fA-F-]{36}\\.(?:jpg|png|gif|webp)$");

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
			throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Images must be 10 MB or smaller.");
		}

		try {
			byte[] bytes = file.getBytes();
			String extension = imageExtension(bytes);
			if (extension == null) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Only valid JPEG, PNG, GIF, and WebP images can be uploaded.");
			}
			String filename = UUID.randomUUID() + extension;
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
