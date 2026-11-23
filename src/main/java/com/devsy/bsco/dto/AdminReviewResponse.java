package com.devsy.bsco.dto;

import com.devsy.bsco.model.Review;

import java.time.Instant;
import java.util.UUID;

public record AdminReviewResponse(
		UUID id,
		String productName,
		String author,
		int rating,
		String text,
		Instant createdAt) {

	public static AdminReviewResponse from(Review review) {
		return new AdminReviewResponse(
				review.getId(),
				review.getProduct().getName(),
				review.getUser().getName() + " " + review.getUser().getSurname(),
				review.getRating(),
				review.getText(),
				review.getCreatedAt());
	}
}
