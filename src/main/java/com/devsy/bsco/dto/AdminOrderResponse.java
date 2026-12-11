package com.devsy.bsco.dto;

import com.devsy.bsco.model.CustomerOrder;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.model.PaymentMethod;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AdminOrderResponse(
		UUID id,
		String customerEmail,
		List<OrderItemResponse> items,
		BigDecimal subtotalAmount,
		BigDecimal discountAmount,
		BigDecimal bankTransferDiscountAmount,
		BigDecimal couponDiscountAmount,
		String couponCode,
		BigDecimal totalAmount,
		PaymentMethod paymentMethod,
		OrderStatus status,
		String trackingCode,
		Instant createdAt) {

	public static AdminOrderResponse from(CustomerOrder order) {
		return new AdminOrderResponse(
				order.getId(),
				order.getUser().getEmail(),
				order.getItems().stream().map(OrderItemResponse::from).toList(),
				order.getSubtotalAmount(),
				order.getDiscountAmount(),
				order.getBankTransferDiscountAmount(),
				order.getCouponDiscountAmount(),
				order.getCouponCode(),
				order.getTotalAmount(),
				order.getPaymentMethod(),
				order.getStatus(),
				order.getTrackingCode(),
				order.getCreatedAt());
	}
}
