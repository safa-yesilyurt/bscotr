package com.devsy.bsco.dto;

import com.devsy.bsco.model.Product;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record ProductResponse(
		UUID id,
		String name,
		String description,
		BigDecimal price,
		List<String> images,
		Map<String, Integer> sizesAndStocks,
		double averageRating,
		long reviewCount,
		boolean active) {

	public static ProductResponse from(Product product, ProductRating rating) {
		return new ProductResponse(
				product.getId(),
				product.getName(),
				product.getDescription(),
				product.getPrice(),
				List.copyOf(product.getImages()),
				Map.copyOf(product.getSizesAndStocks()),
				rating.averageRating(),
				rating.reviewCount(),
				product.isActive());
	}
}
