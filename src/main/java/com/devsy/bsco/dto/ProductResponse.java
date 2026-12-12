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
		BigDecimal discountPrice,
		Integer discountPercent,
		List<String> images,
		Map<String, Integer> sizesAndStocks,
		double averageRating,
		long reviewCount,
		long unitsSold,
		boolean active) {

	public static ProductResponse from(Product product, ProductRating rating) {
		return from(product, rating, 0);
	}

	public static ProductResponse from(Product product, ProductRating rating, long unitsSold) {
		return new ProductResponse(
				product.getId(),
				product.getName(),
				product.getDescription(),
				product.getPrice(),
				product.getDiscountPrice(),
				calculateDiscountPercent(product),
				List.copyOf(product.getImages()),
				Map.copyOf(product.getSizesAndStocks()),
				rating.averageRating(),
				rating.reviewCount(),
				unitsSold,
				product.isActive());
	}

	private static Integer calculateDiscountPercent(Product product) {
		if (product.getDiscountPrice() == null
				|| product.getDiscountPrice().compareTo(BigDecimal.ZERO) <= 0
				|| product.getDiscountPrice().compareTo(product.getPrice()) >= 0) {
			return null;
		}
		return product.getPrice().subtract(product.getDiscountPrice())
				.multiply(BigDecimal.valueOf(100))
				.divide(product.getPrice(), 0, java.math.RoundingMode.HALF_UP)
				.intValue();
	}
}
