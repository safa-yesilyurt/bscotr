package com.devsy.bsco.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CouponValidationRequest(
		@NotBlank @Size(max = 40) String code) {
}
