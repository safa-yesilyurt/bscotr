package com.devsy.bsco.config;

import com.devsy.bsco.model.Role;
import com.devsy.bsco.model.SiteContent;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.ProductRepository;
import com.devsy.bsco.repository.SiteContentRepository;
import com.devsy.bsco.repository.UserRepository;
import com.devsy.bsco.service.MediaStorageService;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import tools.jackson.databind.ObjectMapper;

import java.nio.file.Path;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentCaptor.forClass;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class InitializerTests {
	@TempDir
	Path uploadDirectory;

	@Test
	void localProfileSeedsFaqInTheRequestedOrderWithoutChangingAdminCredentials() throws Exception {
		UserRepository userRepository = mock(UserRepository.class);
		ProductRepository productRepository = mock(ProductRepository.class);
		SiteContentRepository siteContentRepository = mock(SiteContentRepository.class);
		PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
		MockEnvironment environment = new MockEnvironment()
				.withProperty("ADMIN_EMAIL", "admin@bsco.local")
				.withProperty("ADMIN_PASSWORD", "environment-password")
				.withProperty("app.local-admin.email", "devsy@bsco.tr")
				.withProperty("app.local-admin.password", "test1234")
				.withProperty("app.local-admin.name", "DEVSY");
		environment.setActiveProfiles("local");

		User existingAdmin = new User();
		existingAdmin.setEmail("old-admin@example.com");
		existingAdmin.setPasswordHash("existing-hash");
		existingAdmin.setRole(Role.ADMIN);
		when(userRepository.countByRole(Role.ADMIN)).thenReturn(1L);

		Initializer initializer = new Initializer(userRepository, passwordEncoder, environment,
				productRepository, siteContentRepository, new MediaStorageService(uploadDirectory.toString()),
				new ObjectMapper());
		ReflectionTestUtils.setField(initializer, "uploadDirectory", uploadDirectory.toString());
		initializer.run(new DefaultApplicationArguments());

		assertThat(existingAdmin.getEmail()).isEqualTo("old-admin@example.com");
		assertThat(existingAdmin.getPasswordHash()).isEqualTo("existing-hash");
		assertThat(existingAdmin.getRole()).isEqualTo(Role.ADMIN);
		verify(userRepository, never()).save(existingAdmin);

		var savedContent = forClass(SiteContent.class);
		verify(siteContentRepository).save(savedContent.capture());
		var faqItems = new ObjectMapper().readTree(savedContent.getValue().getContentJson())
				.path("faq").path("items");
		assertThat(IntStream.range(0, faqItems.size())
				.mapToObj(index -> faqItems.get(index).path("question").asString()).toList())
				.containsExactly(
						"Siparişimle ilgili destek için size nasıl ulaşabilirim?",
						"Hangi ödeme yöntemlerini kullanabilirim?",
						"Siparişimi nasıl takip edebilirim?",
						"İade ve değişim koşulları nelerdir?",
						"Beden seçerken nelere dikkat etmeliyim?");
	}
}
