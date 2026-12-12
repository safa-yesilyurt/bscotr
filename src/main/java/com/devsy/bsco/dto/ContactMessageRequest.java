package com.devsy.bsco.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ContactMessageRequest(
		@NotBlank @Size(max = 100) String name,
		@NotBlank @Email @Size(max = 320) String email,
		@NotBlank @Size(max = 4000) String message) {
	public ContactMessageRequest {
		email = email == null ? null : email.trim().toLowerCase(java.util.Locale.ROOT);
	}
}
