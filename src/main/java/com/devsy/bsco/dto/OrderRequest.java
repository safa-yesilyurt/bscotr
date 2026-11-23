package com.devsy.bsco.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import com.devsy.bsco.model.PaymentMethod;

import java.util.List;

public record OrderRequest(
		@NotEmpty @Size(max = 50) List<@Valid OrderItemRequest> items,
		@NotNull PaymentMethod paymentMethod) {
}
