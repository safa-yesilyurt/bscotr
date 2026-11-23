package com.devsy.bsco.dto;

import com.devsy.bsco.model.Review;

import java.time.Instant;
import java.util.UUID;

public record ReviewResponse(
		UUID id,
		String customerName,
		int rating,
		String text,
		Instant createdAt) {

	public static ReviewResponse from(Review review) {
		return new ReviewResponse(
				review.getId(),
				review.getUser().getName() + " " + review.getUser().getSurname().substring(0, 1).toUpperCase() + ".",
				review.getRating(),
				review.getText(),
				review.getCreatedAt());
	}
}
