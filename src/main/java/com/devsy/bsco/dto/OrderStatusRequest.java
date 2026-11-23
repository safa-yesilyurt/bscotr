package com.devsy.bsco.dto;

import com.devsy.bsco.model.OrderStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record OrderStatusRequest(
		@NotNull OrderStatus status,
		@Size(max = 100) String trackingCode) {
}
