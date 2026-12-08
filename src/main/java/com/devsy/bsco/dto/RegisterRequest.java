package com.devsy.bsco.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

public record RegisterRequest(
		@NotBlank @Email @Size(max = 320) String email,
		@NotBlank @Size(min = 8, max = 72)
		@Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).+$")
		String password,
		@NotBlank @Size(max = 100) String name,
		@NotBlank @Size(max = 100) String surname,
		@NotBlank @Pattern(regexp = "^\\+[1-9][0-9]{7,14}$")
		String telephoneNumber) {
}
