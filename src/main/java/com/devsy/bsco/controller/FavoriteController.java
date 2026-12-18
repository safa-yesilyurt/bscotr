package com.devsy.bsco.controller;

import com.devsy.bsco.dto.FavoriteResponse;
import com.devsy.bsco.dto.ProductResponse;
import com.devsy.bsco.service.FavoriteService;
import com.devsy.bsco.service.UserService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/favorites")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
@SecurityRequirement(name = "bearerAuth")
public class FavoriteController {
	private final FavoriteService favoriteService;
	private final UserService userService;

	@GetMapping
	public List<ProductResponse> findMine(@AuthenticationPrincipal Jwt principal) {
		return favoriteService.findAll(userService.findByEmail(principal.getSubject()));
	}

	@PostMapping("/{productId}")
	public FavoriteResponse toggle(@AuthenticationPrincipal Jwt principal, @PathVariable("productId") UUID productId) {
		boolean favorited = favoriteService.toggle(userService.findByEmail(principal.getSubject()), productId);
		return new FavoriteResponse(favorited);
	}
}
