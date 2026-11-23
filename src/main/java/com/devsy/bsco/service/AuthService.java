package com.devsy.bsco.service;

import com.devsy.bsco.dto.AuthResponse;
import com.devsy.bsco.dto.LoginRequest;
import com.devsy.bsco.dto.RegisterRequest;
import com.devsy.bsco.dto.UserResponse;
import com.devsy.bsco.validation.TurkishCities;
import com.devsy.bsco.validation.PhoneNumbers;
import com.devsy.bsco.validation.TurkishAddressValidator;
import com.devsy.bsco.model.Role;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {
	private static final long TOKEN_LIFETIME_SECONDS = 3600;

	private final AuthenticationManager authenticationManager;
	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtEncoder jwtEncoder;
	private final TurkishAddressValidator addressValidator;
	private final EmailService emailService;

	@Value("${app.security.jwt-issuer:bsco}")
	private String jwtIssuer;

	@Transactional
	public User register(RegisterRequest request) {
		String email = normalizeEmail(request.email());
		if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must not exceed 72 UTF-8 bytes");
		}
		if (userRepository.existsByEmail(email)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already in use");
		}
		if (!PhoneNumbers.isValid(request.telephoneNumber())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Phone number must include a valid international country code.");
		}

		User user = new User();
		user.setEmail(email);
		user.setPasswordHash(passwordEncoder.encode(request.password()));
		user.setRole(Role.CUSTOMER);
		user.setName(request.name().trim());
		user.setSurname(request.surname().trim());
		user.setTelephoneNumber(request.telephoneNumber().trim());
		user.setAddress(request.address().trim());
		String city = TurkishCities.normalize(request.city());
		if (city == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a valid Turkish city.");
		}
		if (!addressValidator.isValid(city, request.district())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Select a valid district for the chosen city.");
		}
		user.setCity(city);
		user.setDistrict(request.district().trim());
		user.setPostalCode(request.postalCode().trim());
		User saved = userRepository.save(user);
		emailService.sendWelcome(saved.getEmail(), saved.getName());
		return saved;
	}

	@Transactional(readOnly = true)
	public AuthResponse login(LoginRequest request) {
		String email = normalizeEmail(request.email());
		Authentication authentication = authenticationManager.authenticate(
				UsernamePasswordAuthenticationToken.unauthenticated(email, request.password()));
		User user = (User) authentication.getPrincipal();
		Instant now = Instant.now();
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer(jwtIssuer)
				.issuedAt(now)
				.expiresAt(now.plusSeconds(TOKEN_LIFETIME_SECONDS))
				.subject(user.getEmail())
				.claim("authorities", user.getAuthorities().stream()
						.map(authority -> authority.getAuthority())
						.toList())
				.build();
		String token = jwtEncoder.encode(JwtEncoderParameters.from(
				JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
		return new AuthResponse(token, "Bearer", TOKEN_LIFETIME_SECONDS, UserResponse.from(user));
	}

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}
}
