package com.devsy.bsco.service;

import com.devsy.bsco.dto.AuthResponse;
import com.devsy.bsco.dto.LoginRequest;
import com.devsy.bsco.dto.PasswordResetConfirmRequest;
import com.devsy.bsco.dto.PasswordResetRequest;
import com.devsy.bsco.dto.RegisterRequest;
import com.devsy.bsco.dto.UserResponse;
import com.devsy.bsco.validation.PhoneNumbers;
import com.devsy.bsco.model.PasswordResetToken;
import com.devsy.bsco.model.Role;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.PasswordResetTokenRepository;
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
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {
	private static final long TOKEN_LIFETIME_SECONDS = 24 * 60 * 60;
	private static final long RESET_TOKEN_LIFETIME_SECONDS = 30 * 60;
	private static final long RESET_REQUEST_COOLDOWN_SECONDS = 5 * 60;
	private static final SecureRandom SECURE_RANDOM = new SecureRandom();

	private final AuthenticationManager authenticationManager;
	private final UserRepository userRepository;
	private final PasswordResetTokenRepository passwordResetTokenRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtEncoder jwtEncoder;
	private final EmailService emailService;

	@Value("${app.security.jwt-issuer:bsco}")
	private String jwtIssuer;

	@Value("${app.mail.base-url:https://bsco.tr}")
	private String appBaseUrl;

	@Transactional
	public User register(RegisterRequest request) {
		String email = normalizeEmail(request.email());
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
		user.setAddress("");
		user.setMarketingEmailsAllowed(request.marketingEmailsAllowed());
		if (request.marketingEmailsAllowed()) {
			user.setMarketingUnsubscribeToken(UUID.randomUUID().toString());
			user.setMarketingConsentAt(Instant.now());
		}
		User saved = userRepository.save(user);
		return saved;
	}

	@Transactional
	public void requestPasswordReset(PasswordResetRequest request) {
		String email = normalizeEmail(request.email());
		User user = userRepository.findByEmailForUpdate(email).orElse(null);
		if (user == null) {
			return;
		}

		Instant now = Instant.now();
		var latestToken = passwordResetTokenRepository
				.findFirstByUser_IdOrderByCreatedAtDesc(user.getId());
		if (latestToken.filter(token -> token.getCreatedAt()
				.isAfter(now.minusSeconds(RESET_REQUEST_COOLDOWN_SECONDS))).isPresent()) {
			return;
		}

		passwordResetTokenRepository.deleteByUser_Id(user.getId());
		byte[] tokenBytes = new byte[32];
		SECURE_RANDOM.nextBytes(tokenBytes);
		String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);

		PasswordResetToken resetToken = new PasswordResetToken();
		resetToken.setUser(user);
		resetToken.setTokenHash(hashResetToken(rawToken));
		resetToken.setCreatedAt(now);
		resetToken.setExpiresAt(now.plusSeconds(RESET_TOKEN_LIFETIME_SECONDS));
		passwordResetTokenRepository.save(resetToken);

		String baseUrl = appBaseUrl.endsWith("/")
				? appBaseUrl.substring(0, appBaseUrl.length() - 1)
				: appBaseUrl;
		String resetLink = baseUrl + "/login?mode=reset&token=" + rawToken;
		String recipient = user.getEmail();
		String name = user.getName();
		TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
			@Override
			public void afterCommit() {
				emailService.sendPasswordResetAsync(recipient, name, resetLink);
			}
		});
	}

	@Transactional
	public void resetPassword(PasswordResetConfirmRequest request) {
		String tokenHash = hashResetToken(request.token());
		PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHashForUpdate(tokenHash)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Şifre yenileme bağlantısı geçersiz veya süresi dolmuş."));
		if (!resetToken.getExpiresAt().isAfter(Instant.now())) {
			passwordResetTokenRepository.delete(resetToken);
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Şifre yenileme bağlantısının süresi dolmuş. Yeni bağlantı isteyin.");
		}
		if (resetToken.getConsumedAt() != null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Şifre yenileme bağlantısı geçersiz veya daha önce kullanılmış.");
		}

		User user = resetToken.getUser();
		user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
		userRepository.save(user);
		resetToken.setConsumedAt(Instant.now());
		passwordResetTokenRepository.save(resetToken);
	}

	@Transactional(readOnly = true)
	public void validatePasswordReset(String token) {
		String tokenHash = hashResetToken(token);
		PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHash(tokenHash)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Şifre yenileme bağlantısı geçersiz veya süresi dolmuş."));
		if (!resetToken.getExpiresAt().isAfter(Instant.now())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Şifre yenileme bağlantısının süresi dolmuş. Yeni bağlantı isteyin.");
		}
		if (resetToken.getConsumedAt() != null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Şifre yenileme bağlantısı geçersiz veya daha önce kullanılmış.");
		}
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

	private String hashResetToken(String token) {
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256")
					.digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8));
			return java.util.HexFormat.of().formatHex(digest);
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 is not available.", exception);
		}
	}
}
