package com.devsy.bsco.config;

import com.devsy.bsco.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class PasswordEncoderTests {
	@Test
	void supportsThirtyTwoCharacterUnicodePasswordsAndLegacyBcryptHashes() {
		PasswordEncoder encoder = new SecurityConfiguration(mock(UserRepository.class)).passwordEncoder();
		String unicodePassword = "\u0800".repeat(32);
		String legacyPassword = "Legacy1!";
		String encodedPassword = encoder.encode(unicodePassword);
		String legacyHash = new BCryptPasswordEncoder().encode(legacyPassword);

		assertThat(encodedPassword).startsWith("{bcrypt-sha256}");
		assertThat(encoder.matches(legacyPassword, legacyHash)).isTrue();
		assertThat(encoder.matches(unicodePassword, encodedPassword)).isTrue();
		assertThat(encoder.matches(unicodePassword + "x", encodedPassword)).isFalse();
	}
}
