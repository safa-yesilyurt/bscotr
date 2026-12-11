package com.devsy.bsco.controller;

import com.devsy.bsco.dto.CouponValidationRequest;
import com.devsy.bsco.dto.CouponValidationResponse;
import com.devsy.bsco.service.DiscountCouponService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/coupons")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
@SecurityRequirement(name = "bearerAuth")
public class CouponController {
	private final DiscountCouponService discountCouponService;

	@PostMapping("/validate")
	public CouponValidationResponse validate(@Valid @RequestBody CouponValidationRequest request) {
		int percent = discountCouponService.getValidPercent(request.code());
		String normalizedCode = request.code().trim().replaceAll("\\s+", "").toUpperCase(Locale.ROOT);
		return new CouponValidationResponse(normalizedCode, percent);
	}
}
