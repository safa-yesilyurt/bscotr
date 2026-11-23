package com.devsy.bsco.config;

import com.devsy.bsco.model.Role;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Component
@RequiredArgsConstructor
public class AdminInitializer implements ApplicationRunner {
	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final Environment environment;

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		boolean localProfile = environment.acceptsProfiles(Profiles.of("local"));
		long existingAdmins = userRepository.countByRole(Role.ADMIN);
		if (existingAdmins > 1) {
			throw new IllegalStateException("Only one admin account is supported. Remove extra admin accounts before starting.");
		}
		if (existingAdmins == 1) {
			return;
		}

		String email = required(localProfile ? "app.local-admin.email" : "ADMIN_EMAIL")
				.trim().toLowerCase(Locale.ROOT);
		String password = required(localProfile ? "app.local-admin.password" : "ADMIN_PASSWORD");
		int minimumPasswordLength = localProfile ? 6 : 12;
		if (password.length() < minimumPasswordLength
				|| password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
			throw new IllegalStateException("ADMIN_PASSWORD must be between " + minimumPasswordLength + " and 72 characters.");
		}
		if (userRepository.existsByEmail(email)) {
			throw new IllegalStateException("ADMIN_EMAIL is already assigned to a non-admin user.");
		}

		User admin = new User();
		admin.setEmail(email);
		admin.setPasswordHash(passwordEncoder.encode(password));
		admin.setRole(Role.ADMIN);
		admin.setName(localProfile
				? required("app.local-admin.name")
				: environment.getProperty("ADMIN_NAME", "Store"));
		admin.setSurname(localProfile
				? environment.getProperty("app.local-admin.surname", "Administrator")
				: environment.getProperty("ADMIN_SURNAME", "Administrator"));
		admin.setTelephoneNumber(localProfile
				? environment.getProperty("app.local-admin.telephone-number", "+900000000000")
				: environment.getProperty("ADMIN_TELEPHONE_NUMBER", "+900000000000"));
		admin.setAddress(localProfile
				? environment.getProperty("app.local-admin.address", "Not provided")
				: environment.getProperty("ADMIN_ADDRESS", "Not provided"));
		admin.setCity(environment.getProperty("ADMIN_CITY", "İstanbul"));
		admin.setDistrict(environment.getProperty("ADMIN_DISTRICT", "Belirtilmedi"));
		admin.setPostalCode(environment.getProperty("ADMIN_POSTAL_CODE", "00000"));
		userRepository.save(admin);
	}

	private String required(String key) {
		String value = environment.getProperty(key);
		if (value == null || value.isBlank()) {
			throw new IllegalStateException(key + " must be set to initialize the first admin user.");
		}
		return value;
	}
}
