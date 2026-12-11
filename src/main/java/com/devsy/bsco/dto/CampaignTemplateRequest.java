package com.devsy.bsco.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

public record CampaignTemplateRequest(
		@NotBlank @Size(max = 150) @Pattern(regexp = "^[^\\r\\n]*$") String subject,
		@NotBlank @Size(max = 150) String heading,
		@NotBlank @Size(max = 10000) String content,
		@Size(max = 60) String buttonText,
		@Size(max = 1000) String buttonUrl) {
}
