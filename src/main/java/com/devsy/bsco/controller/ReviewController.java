package com.devsy.bsco.controller;

import com.devsy.bsco.dto.ReviewRequest;
import com.devsy.bsco.dto.ReviewResponse;
import com.devsy.bsco.service.ReviewService;
import com.devsy.bsco.service.UserService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/products/{productId}/reviews")
@RequiredArgsConstructor
public class ReviewController {
	private final ReviewService reviewService;
	private final UserService userService;

	@GetMapping
	public List<ReviewResponse> findByProduct(@PathVariable("productId") UUID productId) {
		return reviewService.findByProduct(productId);
	}

	@PostMapping
	@PreAuthorize("hasRole('CUSTOMER')")
	@SecurityRequirement(name = "bearerAuth")
	public ReviewResponse create(
			@AuthenticationPrincipal Jwt principal,
			@PathVariable("productId") UUID productId,
			@Valid @RequestBody ReviewRequest request) {
		return reviewService.create(userService.findByEmail(principal.getSubject()), productId, request);
	}

	@GetMapping("/mine")
	@PreAuthorize("hasRole('CUSTOMER')")
	@SecurityRequirement(name = "bearerAuth")
	public ResponseEntity<ReviewResponse> findMine(
			@AuthenticationPrincipal Jwt principal,
			@PathVariable("productId") UUID productId) {
		var review = reviewService.findMine(userService.findByEmail(principal.getSubject()), productId);
		if (review.isPresent()) {
			return ResponseEntity.ok(review.get());
		}
		return ResponseEntity.noContent().build();
	}

	@PutMapping("/mine")
	@PreAuthorize("hasRole('CUSTOMER')")
	@SecurityRequirement(name = "bearerAuth")
	public ReviewResponse updateMine(
			@AuthenticationPrincipal Jwt principal,
			@PathVariable("productId") UUID productId,
			@Valid @RequestBody ReviewRequest request) {
		return reviewService.update(userService.findByEmail(principal.getSubject()), productId, request);
	}
}
