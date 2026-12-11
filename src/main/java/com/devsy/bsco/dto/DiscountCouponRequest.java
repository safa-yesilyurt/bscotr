package com.devsy.bsco.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record DiscountCouponRequest(
		@NotBlank @Size(max = 40) String code,
		@Min(1) @Max(90) int percent,
		boolean active,
		Instant expiresAt) {
}
