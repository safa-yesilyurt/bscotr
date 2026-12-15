package com.devsy.bsco.service;

import com.devsy.bsco.model.SiteContent;
import com.devsy.bsco.repository.SiteContentRepository;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SiteContentServiceTests {
	private static final UUID CONTENT_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

	private final SiteContentRepository repository = mock(SiteContentRepository.class);
	private final ObjectMapper objectMapper = new ObjectMapper();
	private final MediaStorageService mediaStorageService = mock(MediaStorageService.class);
	private final SiteContentService service = new SiteContentService(repository, objectMapper, mediaStorageService);

	@Test
	void returnsAnEmptyObjectBeforeContentHasBeenSaved() {
		when(repository.findById(CONTENT_ID)).thenReturn(Optional.empty());

		assertThat(service.get().isObject()).isTrue();
		assertThat(service.get().isEmpty()).isTrue();
	}

	@Test
	void savesAndReturnsTheSubmittedJsonObject() {
		var content = objectMapper.createObjectNode().put("announcement", "New season");
		when(repository.findById(CONTENT_ID)).thenReturn(Optional.empty());

		assertThat(service.update(content)).isEqualTo(content);

		var saved = org.mockito.ArgumentCaptor.forClass(SiteContent.class);
		verify(repository).save(saved.capture());
		assertThat(saved.getValue().getId()).isEqualTo(CONTENT_ID);
		assertThat(objectMapper.readTree(saved.getValue().getContentJson()).get("announcement").asString())
				.isEqualTo("New season");
	}

	@Test
	void resetDeletesTheStoredSingleton() {
		service.reset();

		verify(repository).deleteById(CONTENT_ID);
	}

	@Test
	void rejectsExternallyHostedSiteImages() {
		var content = objectMapper.createObjectNode();
		content.putObject("hero").put("imageUrl", "https://example.com/image.jpg");

		assertThatThrownBy(() -> service.update(content))
				.isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
				.hasMessageContaining("must be uploaded");
	}

	@Test
	void rejectsExternallyHostedAboutImages() {
		var content = objectMapper.createObjectNode();
		content.putObject("about").put("imageUrl", "https://example.com/about.jpg");

		assertThatThrownBy(() -> service.update(content))
				.isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
				.hasMessageContaining("must be uploaded");
	}
}
