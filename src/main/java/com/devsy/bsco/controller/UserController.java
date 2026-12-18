package com.devsy.bsco.controller;

import com.devsy.bsco.dto.UserRequest;
import com.devsy.bsco.dto.UserResponse;
import com.devsy.bsco.dto.MarketingPreferenceRequest;
import com.devsy.bsco.service.UserService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
public class UserController {
	private final UserService userService;

	@GetMapping
	@PreAuthorize("hasRole('ADMIN')")
	public List<UserResponse> findAll() {
		return userService.findAll().stream().map(UserResponse::from).toList();
	}

	@GetMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	public UserResponse findById(@PathVariable("id") UUID id) {
		return UserResponse.from(userService.findById(id));
	}

	@GetMapping("/me")
	public UserResponse me(@AuthenticationPrincipal Jwt principal) {
		return UserResponse.from(userService.findByEmail(principal.getSubject()));
	}

	@PutMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	public UserResponse update(@PathVariable("id") UUID id, @Valid @RequestBody UserRequest request) {
		return UserResponse.from(userService.update(id, request));
	}

	@DeleteMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<Void> delete(@PathVariable("id") UUID id) {
		userService.delete(id);
		return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
	}

	@PutMapping("/me")
	public UserResponse updateMe(@AuthenticationPrincipal Jwt principal, @Valid @RequestBody UserRequest request) {
		return UserResponse.from(userService.update(userService.findByEmail(principal.getSubject()).getId(), request));
	}

	@PatchMapping("/me/marketing-preference")
	public UserResponse updateMarketingPreference(
			@AuthenticationPrincipal Jwt principal,
			@Valid @RequestBody MarketingPreferenceRequest request) {
		return UserResponse.from(userService.updateMarketingPreference(
				userService.findByEmail(principal.getSubject()).getId(), request.allowed()));
	}

	@DeleteMapping("/me")
	public ResponseEntity<Void> deleteMe(@AuthenticationPrincipal Jwt principal) {
		userService.delete(userService.findByEmail(principal.getSubject()).getId());
		return ResponseEntity.noContent().build();
	}
}
