package com.devsy.bsco.dto;

import com.devsy.bsco.model.OrderItem;

import java.math.BigDecimal;
import java.util.UUID;

public record OrderItemResponse(
		UUID productId,
		String productName,
		String size,
		int quantity,
		BigDecimal unitPrice,
		BigDecimal lineTotal) {

	public static OrderItemResponse from(OrderItem item) {
		return new OrderItemResponse(
				item.getProduct().getId(),
				item.getProductName(),
				item.getSize(),
				item.getQuantity(),
				item.getUnitPrice(),
				item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
	}
}
