package com.devsy.bsco.controller;

import com.devsy.bsco.dto.ProductRating;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.service.ProductService;
import com.devsy.bsco.service.ReviewService;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequiredArgsConstructor
public class ProductSeoController {
	private static final String DEFAULT_IMAGE = "https://bsco.tr/media/20000000-0000-4000-8000-000000000001.jpg";
	private static final String PRODUCT_FALLBACK_DESCRIPTION =
			"BS Collection abiye ve gece elbisesi koleksiyonundan özel tasarım.";

	private final ProductService productService;
	private final ReviewService reviewService;
	private final ObjectMapper objectMapper;

	@Value("classpath:/static/index.html")
	private Resource indexHtml;

	@Value("${APP_BASE_URL:https://bsco.tr}")
	private String appBaseUrl;

	@GetMapping(value = "/product/{slug}", produces = MediaType.TEXT_HTML_VALUE)
	public ResponseEntity<String> productPage(@PathVariable("slug") String slug) {
		List<Product> products = productService.findAll().stream()
				.sorted((first, second) -> first.getId().compareTo(second.getId()))
				.toList();
		Map<String, Long> slugCounts = ProductSlug.counts(products);
		Product product = products.stream()
				.filter(item -> ProductSlug.forProduct(item, slugCounts).equals(slug))
				.findFirst()
				.orElseGet(() -> findLegacyProduct(products, slug));
		if (product == null) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found");
		}

		String canonicalPath = "/product/" + ProductSlug.forProduct(product, slugCounts);
		String canonicalUrl = baseUrl() + canonicalPath;
		String title = "BS Collection | " + product.getName();
		String description = productDescription(product);
		String imageUrl = product.getImages().isEmpty()
				? DEFAULT_IMAGE
				: absoluteUrl(product.getImages().get(0));
		String html = readTemplate();
		html = replaceTitle(html, title);
		html = replaceMeta(html, "name", "description", description);
		html = replaceMeta(html, "name", "robots", "index, follow, max-image-preview:large");
		html = replaceMeta(html, "property", "og:title", title);
		html = replaceMeta(html, "property", "og:description", description);
		html = replaceMeta(html, "property", "og:type", "product");
		html = replaceMeta(html, "property", "og:url", canonicalUrl);
		html = replaceMeta(html, "property", "og:image", imageUrl);
		html = replaceMeta(html, "property", "og:image:alt", product.getName() + " - BS Collection");
		html = replaceMeta(html, "name", "twitter:title", title);
		html = replaceMeta(html, "name", "twitter:description", description);
		html = replaceMeta(html, "name", "twitter:image", imageUrl);
		html = html.replaceFirst(
				"<link rel=\"canonical\" href=\"[^\"]*\">",
				Matcher.quoteReplacement("<link rel=\"canonical\" href=\"" + escapeHtml(canonicalUrl) + "\">"));
		html = html.replace("</head>",
				productSchema(product, canonicalUrl, description, imageUrl) + "\n</head>");
		return ResponseEntity.ok()
				.cacheControl(CacheControl.noCache())
				.contentType(MediaType.TEXT_HTML)
				.body(html);
	}

	private Product findLegacyProduct(List<Product> products, String slug) {
		String idPrefix = slug;
		Matcher suffix = Pattern.compile("^.*-([0-9a-fA-F]{8})$").matcher(slug);
		if (suffix.matches()) {
			idPrefix = suffix.group(1);
		}
		if (!idPrefix.matches("[0-9a-fA-F]{8}") && !idPrefix.matches(
				"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")) {
			return null;
		}
		String productIdPrefix = idPrefix.toLowerCase();
		return products.stream()
				.filter(product -> product.getId().toString().startsWith(productIdPrefix))
				.findFirst()
				.orElse(null);
	}

	private String productDescription(Product product) {
		String description = product.getName() + " | "
				+ (product.getDescription().isBlank() ? PRODUCT_FALLBACK_DESCRIPTION : product.getDescription().trim());
		return description.length() > 155 ? description.substring(0, 152).trim() + "..." : description;
	}

	private String productSchema(Product product, String canonicalUrl, String description, String imageUrl) {
		BigDecimal price = product.getEffectivePrice();
		boolean inStock = product.getSizesAndStocks().values().stream()
				.anyMatch(quantity -> quantity != null && quantity > 0);
		Map<String, Object> offer = Map.of(
				"@type", "Offer",
				"url", canonicalUrl,
				"priceCurrency", "TRY",
				"price", price.toPlainString(),
				"availability", "https://schema.org/" + (inStock ? "InStock" : "OutOfStock"),
				"itemCondition", "https://schema.org/NewCondition");
		Map<String, Object> schema = Map.of(
				"@context", "https://schema.org",
				"@type", "Product",
				"name", product.getName(),
				"description", description,
				"image", product.getImages().isEmpty()
						? List.of(imageUrl)
						: product.getImages().stream().map(this::absoluteUrl).toList(),
				"sku", product.getId().toString(),
				"brand", Map.of("@type", "Brand", "name", "BS Collection"),
				"offers", offer);
		ProductRating rating = reviewService.ratingStats(product.getId());
		if (rating.reviewCount() > 0) {
			Map<String, Object> productSchema = new LinkedHashMap<>(schema);
			productSchema.put("aggregateRating", Map.of(
					"@type", "AggregateRating",
					"ratingValue", BigDecimal.valueOf(rating.averageRating()).setScale(1, java.math.RoundingMode.HALF_UP),
					"reviewCount", rating.reviewCount(),
					"bestRating", "5",
					"worstRating", "1"));
			schema = productSchema;
		}
		try {
			String json = objectMapper.writeValueAsString(schema)
					.replace("<", "\\u003c")
					.replace(">", "\\u003e")
					.replace("&", "\\u0026");
			return "<script type=\"application/ld+json\" data-product-schema=\"true\">"
					+ json + "</script>";
		} catch (JacksonException exception) {
			throw new IllegalStateException("Could not serialize product structured data.", exception);
		}
	}

	private String absoluteUrl(String path) {
		return path.startsWith("http://") || path.startsWith("https://")
				? path
				: baseUrl() + (path.startsWith("/") ? path : "/" + path);
	}

	private String baseUrl() {
		return appBaseUrl.replaceAll("/+$", "");
	}

	private String readTemplate() {
		try (var input = indexHtml.getInputStream()) {
			return new String(input.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
		} catch (IOException exception) {
			throw new IllegalStateException("Could not load the frontend HTML template for product SEO.", exception);
		}
	}

	private String replaceTitle(String html, String title) {
		return html.replaceFirst(
				"<title>[\\s\\S]*?</title>",
				Matcher.quoteReplacement("<title>" + escapeHtml(title) + "</title>"));
	}

	private String replaceMeta(String html, String keyAttribute, String key, String value) {
		String tagPattern = "<meta\\s+" + Pattern.quote(keyAttribute) + "=\"" + Pattern.quote(key) + "\"[^>]*>";
		Matcher matcher = Pattern.compile(tagPattern).matcher(html);
		if (!matcher.find()) {
			throw new IllegalStateException("Frontend SEO template is missing meta tag " + key + ".");
		}
		String tag = matcher.group();
		String content = "content=\"" + escapeHtml(value) + "\"";
		String updatedTag = tag.replaceFirst(
				"content=\"[^\"]*\"",
				Matcher.quoteReplacement(content));
		if (updatedTag.equals(tag)) {
			throw new IllegalStateException("Frontend SEO meta tag is missing its content attribute: " + key + ".");
		}
		return matcher.replaceFirst(Matcher.quoteReplacement(updatedTag));
	}

	private String escapeHtml(String value) {
		return value.replace("&", "&amp;")
				.replace("\"", "&quot;")
				.replace("<", "&lt;")
				.replace(">", "&gt;")
				.replace("'", "&#39;");
	}
}
