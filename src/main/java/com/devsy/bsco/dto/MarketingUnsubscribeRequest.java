package com.devsy.bsco.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MarketingUnsubscribeRequest(
		@NotBlank @Size(max = 36) String token) {
}
