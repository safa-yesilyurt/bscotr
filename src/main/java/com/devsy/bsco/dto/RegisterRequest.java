package com.devsy.bsco.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

public record RegisterRequest(
		@NotBlank @Email @Size(max = 320) String email,
		@NotBlank @Size(min = 8, max = 72) String password,
		@NotBlank @Size(max = 100) String name,
		@NotBlank @Size(max = 100) String surname,
		@NotBlank @Pattern(regexp = "^\\+[1-9][0-9]{7,14}$")
		String telephoneNumber,
		@NotBlank @Size(max = 500) String address,
		@NotBlank @Size(max = 100) String city,
		@NotBlank @Size(max = 100) String district,
		@NotBlank @Pattern(regexp = "^[0-9]{5}$") String postalCode) {
}
