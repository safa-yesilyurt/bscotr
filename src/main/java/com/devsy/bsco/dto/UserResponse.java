package com.devsy.bsco.dto;

import com.devsy.bsco.model.Role;
import com.devsy.bsco.model.User;

import java.util.UUID;

public record UserResponse(
		UUID id,
		String email,
		Role role,
		String name,
		String surname,
		String telephoneNumber,
		String address,
		String city,
		String district,
		String postalCode,
		boolean marketingEmailsAllowed) {

	public static UserResponse from(User user) {
		return new UserResponse(
				user.getId(),
				user.getEmail(),
				user.getRole(),
				user.getName(),
				user.getSurname(),
				user.getTelephoneNumber(),
				user.getAddress(),
				user.getCity(),
				user.getDistrict(),
				user.getPostalCode(),
				user.isMarketingEmailsAllowed());
	}
}
