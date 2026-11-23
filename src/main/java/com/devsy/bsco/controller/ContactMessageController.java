package com.devsy.bsco.controller;

import com.devsy.bsco.dto.ContactMessageRequest;
import com.devsy.bsco.dto.CustomerContactMessageResponse;
import com.devsy.bsco.service.ContactMessageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.devsy.bsco.service.UserService;
import java.util.List;

@RestController
@RequestMapping("/api/contact")
@RequiredArgsConstructor
public class ContactMessageController {
	private final ContactMessageService contactMessageService;
	private final UserService userService;

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public CustomerContactMessageResponse create(@Valid @RequestBody ContactMessageRequest request,
			@AuthenticationPrincipal Jwt principal) {
		if (principal != null) {
			return contactMessageService.createForUser(
					userService.findByEmail(principal.getSubject()), request);
		}
		return contactMessageService.create(request);
	}

	@GetMapping("/mine")
	public List<CustomerContactMessageResponse> mine(@AuthenticationPrincipal Jwt principal) {
		return contactMessageService.findMine(
				userService.findByEmail(principal.getSubject()));
	}
}
