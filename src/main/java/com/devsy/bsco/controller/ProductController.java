package com.devsy.bsco.controller;

import com.devsy.bsco.dto.ProductRequest;
import com.devsy.bsco.dto.ProductRating;
import com.devsy.bsco.dto.ProductResponse;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.service.ProductService;
import com.devsy.bsco.service.ReviewService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import lombok.RequiredArgsConstructor;

import java.net.URI;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.SerializationFeature;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {
	private final ProductService productService;
	private final ReviewService reviewService;
	private final CustomerOrderRepository orderRepository;
	private final ObjectMapper objectMapper;

	@GetMapping
	public ResponseEntity<List<ProductResponse>> findAll(
			@RequestHeader(value = "If-None-Match", required = false) String ifNoneMatch) {
		List<Product> products = productService.findAll();
		var ratings = reviewService.ratingStats(products.stream().map(Product::getId).toList());
		Map<UUID, Long> unitsSold = orderRepository.findProductSales(OrderStatus.COMPLETED).stream()
				.collect(Collectors.toMap(
						sales -> sales.getProductId(),
						sales -> sales.getUnitsSold()));
		List<ProductResponse> responses = products.stream()
				.map(product -> ProductResponse.from(product,
						ratings.getOrDefault(product.getId(), ProductRating.empty()),
						unitsSold.getOrDefault(product.getId(), 0L)))
				.toList();
		String etag = productEtag(responses);
		ResponseEntity.BodyBuilder response = ResponseEntity.ok()
				.eTag(etag)
				.cacheControl(CacheControl.noCache().cachePrivate());
		if (matchesEtag(ifNoneMatch, etag)) {
			return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
					.eTag(etag)
					.cacheControl(CacheControl.noCache().cachePrivate())
					.build();
		}
		return response.body(responses);
	}

	private String productEtag(List<ProductResponse> products) {
		try {
			byte[] json = objectMapper.writer()
					.with(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS)
					.writeValueAsBytes(products);
			byte[] digest = MessageDigest.getInstance("SHA-256").digest(json);
			return "\"" + HexFormat.of().formatHex(digest) + "\"";
		} catch (JacksonException | NoSuchAlgorithmException exception) {
			throw new IllegalStateException("Product response could not be fingerprinted.", exception);
		}
	}

	private boolean matchesEtag(String ifNoneMatch, String etag) {
		if (ifNoneMatch == null) {
			return false;
		}
		return java.util.Arrays.stream(ifNoneMatch.split(","))
				.map(String::trim)
				.anyMatch(candidate -> candidate.equals("*")
						|| candidate.equals(etag)
						|| candidate.equals("W/" + etag));
	}

	@GetMapping("/{id}")
	public ProductResponse findById(@PathVariable("id") UUID id) {
		var product = productService.findById(id);
		return ProductResponse.from(product, reviewService.ratingStats(product.getId()));
	}

	@PostMapping
	@PreAuthorize("hasRole('ADMIN')")
	@SecurityRequirement(name = "bearerAuth")
	public ResponseEntity<ProductResponse> create(@Valid @RequestBody ProductRequest request) {
		Product product = productService.create(request);
		URI location = ServletUriComponentsBuilder.fromCurrentRequest()
				.path("/{id}")
				.buildAndExpand(product.getId())
				.toUri();
		return ResponseEntity.created(location)
				.body(ProductResponse.from(product, ProductRating.empty()));
	}

	@PutMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	@SecurityRequirement(name = "bearerAuth")
	public ProductResponse update(@PathVariable("id") UUID id, @Valid @RequestBody ProductRequest request) {
		Product product = productService.update(id, request);
		return ProductResponse.from(product, reviewService.ratingStats(product.getId()));
	}

	@DeleteMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	@SecurityRequirement(name = "bearerAuth")
	public ResponseEntity<Void> delete(@PathVariable("id") UUID id) {
		productService.delete(id);
		return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
	}
}
