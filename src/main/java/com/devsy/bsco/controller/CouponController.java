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
public class CouponController {
	private final DiscountCouponService discountCouponService;

	@PostMapping("/validate")
	public CouponValidationResponse validate(@Valid @RequestBody CouponValidationRequest request) {
		int percent = discountCouponService.getValidPercent(request.code());
		String normalizedCode = request.code().trim()
				.replace('ı', 'i').replace('İ', 'i')
				.replace('ğ', 'g').replace('Ğ', 'g')
				.replace('ü', 'u').replace('Ü', 'u')
				.replace('ş', 's').replace('Ş', 's')
				.replace('ö', 'o').replace('Ö', 'o')
				.replace('ç', 'c').replace('Ç', 'c')
				.replaceAll("\\s+", "")
				.toUpperCase(Locale.forLanguageTag("tr-TR"));
		return new CouponValidationResponse(normalizedCode, percent);
	}
}
