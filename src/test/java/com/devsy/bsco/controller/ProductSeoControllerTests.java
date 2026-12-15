package com.devsy.bsco.controller;

import com.devsy.bsco.dto.ProductRating;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.service.ProductService;
import com.devsy.bsco.service.ReviewService;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ProductSeoControllerTests {
	private static final String HTML_TEMPLATE = """
			<!doctype html>
			<html lang="tr">
			<head>
			  <meta name="description" content="Home description">
			  <meta name="robots" content="index, follow">
			  <meta property="og:title" content="Home title">
			  <meta property="og:description" content="Home description">
			  <meta property="og:type" content="website">
			  <meta property="og:url" content="https://bsco.tr/">
			  <meta property="og:image" content="https://bsco.tr/default.jpg">
			  <meta property="og:image:alt" content="Default image">
			  <meta name="twitter:title" content="Home title">
			  <meta name="twitter:description" content="Home description">
			  <meta name="twitter:image" content="https://bsco.tr/default.jpg">
			  <link rel="canonical" href="https://bsco.tr/">
			  <title>Home title</title>
			</head>
			<body><div id="root"></div></body>
			</html>
			""";

	private final ProductService productService = mock(ProductService.class);
	private final ReviewService reviewService = mock(ReviewService.class);
	private final ProductSeoController controller =
			new ProductSeoController(productService, reviewService, new ObjectMapper());

	ProductSeoControllerTests() {
		ReflectionTestUtils.setField(controller, "indexHtml",
				new ByteArrayResource(HTML_TEMPLATE.getBytes(StandardCharsets.UTF_8)));
		ReflectionTestUtils.setField(controller, "appBaseUrl", "https://bsco.tr/");
	}

	@Test
	void rendersProductMetadataAndStructuredDataForCanonicalProductRoute() {
		Product product = product("Şık Gece Elbisesi", "Zarif özel davet tasarımı.", new BigDecimal("1250.00"));
		when(productService.findAll()).thenReturn(List.of(product));
		when(reviewService.ratingStats(product.getId())).thenReturn(new ProductRating(4.5, 2));

		var response = controller.productPage("sik-gece-elbisesi");

		assertThat(response.getStatusCode().value()).isEqualTo(200);
		assertThat(response.getHeaders().getContentType()).hasToString("text/html");
		assertThat(response.getBody())
				.contains("<title>BS Collection | Şık Gece Elbisesi</title>")
				.contains("<body><div id=\"root\"></div></body>")
				.contains("name=\"description\" content=\"Şık Gece Elbisesi | Zarif özel davet tasarımı.\"")
				.contains("property=\"og:url\" content=\"https://bsco.tr/product/sik-gece-elbisesi\"")
				.contains("property=\"og:image\" content=\"https://bsco.tr/media/product.jpg\"")
				.contains("<link rel=\"canonical\" href=\"https://bsco.tr/product/sik-gece-elbisesi\">")
				.contains("\"@type\":\"Product\"")
				.contains("\"price\":\"1250.00\"")
				.contains("\"availability\":\"https://schema.org/InStock\"")
				.contains("\"ratingValue\":4.5")
				.contains("\"reviewCount\":2");
	}

	@Test
	void escapesProductMetadataAndSupportsLegacyIdUrls() {
		Product product = product("Gece <Elbisesi>", "Tasarım \"özel\" & zarif.", new BigDecimal("999.00"));
		when(productService.findAll()).thenReturn(List.of(product));

		var response = controller.productPage(product.getId().toString());

		assertThat(response.getBody())
				.contains("<title>BS Collection | Gece &lt;Elbisesi&gt;</title>")
				.contains("property=\"og:url\" content=\"https://bsco.tr/product/gece-elbisesi\"")
				.contains("Tasarım &quot;özel&quot; &amp; zarif.")
				.contains("\\u003c");
	}

	@Test
	void returnsNotFoundForInactiveOrUnknownProducts() {
		when(productService.findAll()).thenReturn(List.of());

		assertThatThrownBy(() -> controller.productPage("unknown-product"))
				.isInstanceOf(ResponseStatusException.class)
				.hasMessageContaining("404 NOT_FOUND");
	}

	private Product product(String name, String description, BigDecimal price) {
		Product product = new Product();
		product.setId(UUID.fromString("a0a00000-0000-4000-8000-000000000001"));
		product.setName(name);
		product.setDescription(description);
		product.setPrice(price);
		product.setImages(List.of("/media/product.jpg"));
		product.setSizesAndStocks(Map.of("38", 2));
		when(reviewService.ratingStats(product.getId())).thenReturn(new ProductRating(0, 0));
		return product;
	}
}
