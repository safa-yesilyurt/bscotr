package com.devsy.bsco.controller;

import com.devsy.bsco.dto.MarketingUnsubscribeRequest;
import com.devsy.bsco.service.MarketingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/marketing")
@RequiredArgsConstructor
public class MarketingController {
	private final MarketingService marketingService;

	@PostMapping("/unsubscribe")
	public ResponseEntity<Void> unsubscribe(@Valid @RequestBody MarketingUnsubscribeRequest request) {
		marketingService.unsubscribe(request.token());
		return ResponseEntity.noContent().build();
	}
}
