package com.devsy.bsco.controller;

import com.devsy.bsco.dto.OrderRequest;
import com.devsy.bsco.dto.OrderResponse;
import com.devsy.bsco.dto.OrderStatusRequest;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.service.OrderService;
import com.devsy.bsco.service.UserService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
	private final OrderService orderService;
	private final UserService userService;

	@PostMapping
	public ResponseEntity<OrderResponse> create(
			@AuthenticationPrincipal Jwt principal,
			@Valid @RequestBody OrderRequest request) {
		if (principal == null) {
			return ResponseEntity.status(HttpStatus.CREATED)
					.body(orderService.create(null, request));
		}
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(orderService.create(userService.findByEmail(principal.getSubject()), request));
	}

	@GetMapping
	@PreAuthorize("hasRole('CUSTOMER')")
	@SecurityRequirement(name = "bearerAuth")
	public List<OrderResponse> findMineOrAll(
			@AuthenticationPrincipal Jwt principal,
			@RequestParam(name = "status", required = false) OrderStatus status) {
		return orderService.findOrders(userService.findByEmail(principal.getSubject()), status);
	}

	@GetMapping("/{id}")
	@PreAuthorize("hasRole('CUSTOMER')")
	@SecurityRequirement(name = "bearerAuth")
	public OrderResponse findById(@AuthenticationPrincipal Jwt principal, @PathVariable("id") UUID id) {
		return orderService.findById(userService.findByEmail(principal.getSubject()), id);
	}

	@PatchMapping("/{id}/status")
	@PreAuthorize("hasRole('ADMIN')")
	public OrderResponse updateStatus(@PathVariable("id") UUID id, @Valid @RequestBody OrderStatusRequest request) {
		return orderService.updateStatus(id, request);
	}
}
