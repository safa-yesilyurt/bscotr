package com.devsy.bsco.controller;

import com.devsy.bsco.dto.AuthResponse;
import com.devsy.bsco.dto.LoginRequest;
import com.devsy.bsco.dto.PasswordResetConfirmRequest;
import com.devsy.bsco.dto.PasswordResetRequest;
import com.devsy.bsco.dto.RegisterRequest;
import com.devsy.bsco.dto.UserResponse;
import com.devsy.bsco.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
	private final AuthService authService;

	@PostMapping("/register")
	public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(UserResponse.from(authService.register(request)));
	}

	@PostMapping("/login")
	public AuthResponse login(@Valid @RequestBody LoginRequest request) {
		return authService.login(request);
	}

	@PostMapping("/password-reset/request")
	public ResponseEntity<Void> requestPasswordReset(
			@Valid @RequestBody PasswordResetRequest request) {
		authService.requestPasswordReset(request);
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/password-reset/confirm")
	public ResponseEntity<Void> confirmPasswordReset(
			@Valid @RequestBody PasswordResetConfirmRequest request) {
		authService.resetPassword(request);
		return ResponseEntity.noContent().build();
	}

	@GetMapping("/password-reset/validate")
	public ResponseEntity<Void> validatePasswordReset(@RequestParam("token") String token) {
		authService.validatePasswordReset(token);
		return ResponseEntity.noContent().build();
	}
}
