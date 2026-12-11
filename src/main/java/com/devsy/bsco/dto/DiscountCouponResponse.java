package com.devsy.bsco.dto;

import com.devsy.bsco.model.DiscountCoupon;

import java.time.Instant;
import java.util.UUID;

public record DiscountCouponResponse(
		UUID id,
		String code,
		int percent,
		boolean active,
		Instant expiresAt,
		Instant createdAt) {
	public static DiscountCouponResponse from(DiscountCoupon coupon) {
		return new DiscountCouponResponse(
				coupon.getId(), coupon.getCode(), coupon.getPercent(), coupon.isActive(),
				coupon.getExpiresAt(), coupon.getCreatedAt());
	}
}
