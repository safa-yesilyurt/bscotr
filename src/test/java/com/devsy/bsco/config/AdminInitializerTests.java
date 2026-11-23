package com.devsy.bsco.config;

import com.devsy.bsco.model.Role;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AdminInitializerTests {
	@Test
	void localProfileDoesNotChangeExistingAdminCredentials() {
		UserRepository userRepository = mock(UserRepository.class);
		PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
		MockEnvironment environment = new MockEnvironment()
				.withProperty("ADMIN_EMAIL", "admin@bsco.local")
				.withProperty("ADMIN_PASSWORD", "environment-password")
				.withProperty("app.local-admin.email", "devsy@bsco.tr")
				.withProperty("app.local-admin.password", "test123")
				.withProperty("app.local-admin.name", "DEVSY");
		environment.setActiveProfiles("local");

		User existingAdmin = new User();
		existingAdmin.setEmail("old-admin@example.com");
		existingAdmin.setPasswordHash("existing-hash");
		existingAdmin.setRole(Role.ADMIN);
		when(userRepository.countByRole(Role.ADMIN)).thenReturn(1L);

		new AdminInitializer(userRepository, passwordEncoder, environment)
				.run(new DefaultApplicationArguments());

		assertThat(existingAdmin.getEmail()).isEqualTo("old-admin@example.com");
		assertThat(existingAdmin.getPasswordHash()).isEqualTo("existing-hash");
		assertThat(existingAdmin.getRole()).isEqualTo(Role.ADMIN);
		verify(userRepository, never()).save(existingAdmin);
	}
}
