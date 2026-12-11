package com.devsy.bsco.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Digits;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record ProductRequest(
		@NotBlank @Size(max = 200) String name,
		@NotBlank String description,
		@NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal price,
		@Positive @Digits(integer = 10, fraction = 2) BigDecimal discountPrice,
		@NotEmpty List<@NotBlank @Size(max = 2048) String> images,
		@NotEmpty Map<@NotBlank @Size(max = 30) String, @NotNull @PositiveOrZero Integer> sizesAndStocks) {
}
