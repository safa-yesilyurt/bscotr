package com.devsy.bsco.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import com.devsy.bsco.model.PaymentMethod;

import java.util.List;

public record OrderRequest(
		@NotEmpty @Size(max = 50) List<@Valid OrderItemRequest> items,
		@NotNull PaymentMethod paymentMethod,
		@Size(max = 40) String discountCode,
		@Valid GuestOrderDetails guestDetails) {
	public record GuestOrderDetails(
			@NotBlank @Size(max = 100) String firstName,
			@NotBlank @Size(max = 100) String lastName,
			@NotBlank @Email @Size(max = 320) String email,
			@NotBlank @Size(max = 32) String phone,
			@NotBlank @Size(max = 500) String address,
			@NotBlank @Size(max = 100) String city,
			@NotBlank @Size(max = 100) String district,
			@NotBlank @Pattern(regexp = "\\d{5}") String postalCode) {
		public GuestOrderDetails {
			email = email == null ? null : email.trim().toLowerCase(java.util.Locale.ROOT);
		}
	}
	public OrderRequest(List<@Valid OrderItemRequest> items, PaymentMethod paymentMethod) {
		this(items, paymentMethod, null, null);
	}
}
