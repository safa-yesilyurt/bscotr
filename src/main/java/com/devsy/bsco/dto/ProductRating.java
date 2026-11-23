package com.devsy.bsco.dto;

public record ProductRating(double averageRating, long reviewCount) {
	public static ProductRating empty() {
		return new ProductRating(0, 0);
	}
}
