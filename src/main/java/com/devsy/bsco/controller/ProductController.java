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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import lombok.RequiredArgsConstructor;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {
	private final ProductService productService;
	private final ReviewService reviewService;
	private final CustomerOrderRepository orderRepository;

	@GetMapping
	public List<ProductResponse> findAll() {
		List<Product> products = productService.findAll();
		var ratings = reviewService.ratingStats(products.stream().map(Product::getId).toList());
		Map<UUID, Long> unitsSold = orderRepository.findProductSales(OrderStatus.COMPLETED).stream()
				.collect(Collectors.toMap(
						sales -> sales.getProductId(),
						sales -> sales.getUnitsSold()));
		return products.stream()
				.map(product -> ProductResponse.from(product,
						ratings.getOrDefault(product.getId(), ProductRating.empty()),
						unitsSold.getOrDefault(product.getId(), 0L)))
				.toList();
	}

	@GetMapping("/{id}")
	public ProductResponse findById(@PathVariable UUID id) {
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
	public ProductResponse update(@PathVariable UUID id, @Valid @RequestBody ProductRequest request) {
		Product product = productService.update(id, request);
		return ProductResponse.from(product, reviewService.ratingStats(product.getId()));
	}

	@DeleteMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	@SecurityRequirement(name = "bearerAuth")
	public ResponseEntity<Void> delete(@PathVariable UUID id) {
		productService.delete(id);
		return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
	}
}
