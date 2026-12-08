package com.devsy.bsco.dto;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

public record UserRequest(
		@Size(max = 100) String name,
		@Size(max = 100) String surname,
		@Pattern(regexp = "^\\+[1-9][0-9]{7,14}$") String telephoneNumber,
		@Size(max = 500) String address,
		@Size(max = 100) String city,
		@Size(max = 100) String district,
		@Pattern(regexp = "^[0-9]{5}$") String postalCode,
		@Size(min = 8, max = 72)
		@Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).+$")
		String newPassword) {

	public UserRequest(
			String name,
			String surname,
			String telephoneNumber,
			String address,
			String city,
			String district,
			String postalCode) {
		this(name, surname, telephoneNumber, address, city, district, postalCode, null);
	}
}
