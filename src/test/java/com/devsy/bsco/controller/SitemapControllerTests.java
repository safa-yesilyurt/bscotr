package com.devsy.bsco.controller;

import com.devsy.bsco.model.Product;
import com.devsy.bsco.service.ProductService;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SitemapControllerTests {
	private final ProductService productService = mock(ProductService.class);
	private final SitemapController controller = new SitemapController(productService);

	@Test
	void listsCanonicalProductUrlsWithTurkishNamesAsAsciiSlugs() {
		UUID firstProductId = UUID.fromString("a0a00000-0000-4000-8000-000000000001");
		UUID secondProductId = UUID.fromString("b0b00000-0000-4000-8000-000000000002");
		Product firstProduct = new Product();
		firstProduct.setId(firstProductId);
		firstProduct.setName("Şık Özel Tasarım");
		Product secondProduct = new Product();
		secondProduct.setId(secondProductId);
		secondProduct.setName("Sik Ozel Tasarim");
		when(productService.findAll()).thenReturn(List.of(firstProduct, secondProduct));
		ReflectionTestUtils.setField(controller, "appBaseUrl", "https://bsco.tr/");

		var response = controller.sitemap();

		assertThat(response.getHeaders().getContentType()).hasToString("application/xml");
		assertThat(response.getBody())
				.contains("<loc>https://bsco.tr/</loc>")
				.contains("<loc>https://bsco.tr/collection</loc>")
				.contains("<loc>https://bsco.tr/about</loc>")
				.contains("<loc>https://bsco.tr/product/sik-ozel-tasarim-a0a00000</loc>")
				.contains("<loc>https://bsco.tr/product/sik-ozel-tasarim-b0b00000</loc>");
	}
}
