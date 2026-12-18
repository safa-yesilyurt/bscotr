package com.devsy.bsco.controller;

import com.devsy.bsco.dto.NotificationResponse;
import com.devsy.bsco.service.NotificationService;
import com.devsy.bsco.service.UserService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
public class NotificationController {
	private final NotificationService notificationService;
	private final UserService userService;

	@GetMapping
	public List<NotificationResponse> mine(@AuthenticationPrincipal Jwt principal) {
		return notificationService.findMine(userService.findByEmail(principal.getSubject()));
	}

	@GetMapping("/unread-count")
	public java.util.Map<String, Long> unreadCount(@AuthenticationPrincipal Jwt principal) {
		var user = userService.findByEmail(principal.getSubject());
		return java.util.Map.of("count", notificationService.unreadCount(user));
	}

	@PatchMapping("/{id}/read")
	public NotificationResponse markRead(@AuthenticationPrincipal Jwt principal, @PathVariable("id") UUID id) {
		var user = userService.findByEmail(principal.getSubject());
		return notificationService.markRead(user, id);
	}

	@PatchMapping("/read-all")
	public void markAllRead(@AuthenticationPrincipal Jwt principal) {
		var user = userService.findByEmail(principal.getSubject());
		notificationService.markAllRead(user);
	}

}
