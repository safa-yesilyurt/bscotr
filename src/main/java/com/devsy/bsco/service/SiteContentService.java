package com.devsy.bsco.service;

import com.devsy.bsco.model.SiteContent;
import com.devsy.bsco.repository.SiteContentRepository;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class SiteContentService {
	private static final UUID CONTENT_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
	private static final int MAX_CONTENT_BYTES = 1024 * 1024;

	private final SiteContentRepository siteContentRepository;
	private final ObjectMapper objectMapper;
	private final MediaStorageService mediaStorageService;

	@Transactional(readOnly = true)
	public JsonNode get() {
		return siteContentRepository.findById(CONTENT_ID)
				.map(content -> {
					try {
						JsonNode storedContent = objectMapper.readTree(content.getContentJson());
						sanitizeImage(storedContent, "hero");
						sanitizeImage(storedContent, "atelier");
						sanitizeImage(storedContent, "about");
						return storedContent;
					} catch (JacksonException exception) {
						throw new IllegalStateException("Stored site content is invalid JSON.", exception);
					}
				})
				.orElseGet(objectMapper::createObjectNode);
	}

	public JsonNode update(JsonNode content) {
		if (content == null || !content.isObject()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Site content must be a JSON object.");
		}
		validateImage(content, "hero");
		validateImage(content, "atelier");
		validateImage(content, "about");

		try {
			String json = objectMapper.writeValueAsString(content);
			if (json.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > MAX_CONTENT_BYTES) {
				throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Site content exceeds the 1 MB limit.");
			}
			SiteContent stored = siteContentRepository.findById(CONTENT_ID).orElseGet(SiteContent::new);
			stored.setId(CONTENT_ID);
			stored.setContentJson(json);
			siteContentRepository.save(stored);
			return content;
		} catch (JacksonException exception) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Site content could not be serialized.");
		}
	}

	public JsonNode reset() {
		siteContentRepository.deleteById(CONTENT_ID);
		return objectMapper.createObjectNode();
	}

	private void validateImage(JsonNode content, String section) {
		JsonNode sectionNode = content.path(section);
		JsonNode image = sectionNode.path("imageUrl");
		if (image.isMissingNode() || image.isNull() || (image.isTextual() && image.asText().isBlank())) {
			return;
		}
		if (!image.isTextual() || !mediaStorageService.isStoredMediaUrl(image.asText())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					section + " image must be uploaded through the media upload endpoint.");
		}
	}

	private void sanitizeImage(JsonNode content, String section) {
		if (content instanceof tools.jackson.databind.node.ObjectNode root
				&& root.path(section) instanceof tools.jackson.databind.node.ObjectNode sectionNode) {
			JsonNode image = sectionNode.get("imageUrl");
			if (image != null && !image.isNull()
					&& (!image.isTextual() || !image.asText().isBlank()
					&& !mediaStorageService.isStoredMediaUrl(image.asText()))) {
				sectionNode.putNull("imageUrl");
			}
		}
	}
}
