package com.devsy.bsco.controller;

import com.devsy.bsco.service.SiteContentService;
import tools.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/site-content")
@RequiredArgsConstructor
public class SiteContentController {
	private final SiteContentService siteContentService;

	@GetMapping
	public JsonNode get() {
		return siteContentService.get();
	}
}
