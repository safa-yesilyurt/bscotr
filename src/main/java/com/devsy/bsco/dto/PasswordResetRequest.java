package com.devsy.bsco.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PasswordResetRequest(
		@NotBlank @Email @Size(max = 320) String email) {
	public PasswordResetRequest {
		email = email == null ? null : email.trim().toLowerCase(java.util.Locale.ROOT);
	}
}
