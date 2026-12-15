package com.devsy.bsco.controller;

import com.devsy.bsco.model.Product;
import com.devsy.bsco.service.ProductService;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class SitemapController {
	private final ProductService productService;

	@Value("${APP_BASE_URL:https://bsco.tr}")
	private String appBaseUrl;

	@GetMapping(value = "/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
	public ResponseEntity<String> sitemap() {
		String baseUrl = appBaseUrl.replaceAll("/+$", "");
		StringBuilder xml = new StringBuilder("""
				<?xml version="1.0" encoding="UTF-8"?>
				<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
				  <url><loc>%s/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>
				  <url><loc>%s/collection</loc><changefreq>daily</changefreq><priority>0.9</priority></url>
				  <url><loc>%s/about</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
				""".formatted(baseUrl, baseUrl, baseUrl));

		List<Product> products = productService.findAll().stream()
				.sorted((first, second) -> first.getId().compareTo(second.getId()))
				.toList();
		Map<String, Long> slugCounts = ProductSlug.counts(products);
		products.stream()
				.map(product -> productUrl(baseUrl, product, slugCounts))
				.forEach(url -> xml.append("  <url><loc>")
						.append(url)
						.append("</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>\n"));

		xml.append("</urlset>");
		return ResponseEntity.ok()
				.contentType(MediaType.APPLICATION_XML)
				.body(xml.toString());
	}

	private String productUrl(String baseUrl, Product product, Map<String, Long> slugCounts) {
		return baseUrl + "/product/" + ProductSlug.forProduct(product, slugCounts);
	}
}
