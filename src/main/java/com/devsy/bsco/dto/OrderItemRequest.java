package com.devsy.bsco.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;
import jakarta.validation.constraints.Size;

public record OrderItemRequest(
		@NotNull UUID productId,
		@NotBlank @Size(max = 30) String size,
		@Min(1) @Max(1000) int quantity) {
}
