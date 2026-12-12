package com.devsy.bsco.service;

import com.devsy.bsco.dto.DiscountCouponRequest;
import com.devsy.bsco.dto.DiscountCouponResponse;
import com.devsy.bsco.model.DiscountCoupon;
import com.devsy.bsco.repository.DiscountCouponRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class DiscountCouponService {
	private final DiscountCouponRepository couponRepository;

	@Transactional(readOnly = true)
	public List<DiscountCouponResponse> findAll() {
		return couponRepository.findAll().stream().map(DiscountCouponResponse::from).toList();
	}

	public DiscountCouponResponse create(DiscountCouponRequest request) {
		String code = normalizeCode(request.code());
		if (couponRepository.existsByCodeIgnoreCase(code)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Bu indirim kodu zaten tanımlı.");
		}
		DiscountCoupon coupon = new DiscountCoupon();
		coupon.setCode(code);
		coupon.setPercent(request.percent());
		coupon.setActive(request.active());
		coupon.setExpiresAt(request.expiresAt());
		return DiscountCouponResponse.from(couponRepository.save(coupon));
	}

	public DiscountCouponResponse update(UUID id, DiscountCouponRequest request) {
		DiscountCoupon coupon = couponRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "İndirim kodu bulunamadı."));
		String code = normalizeCode(request.code());
		if (!coupon.getCode().equalsIgnoreCase(code) && couponRepository.existsByCodeIgnoreCase(code)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Bu indirim kodu zaten tanımlı.");
		}
		coupon.setCode(code);
		coupon.setPercent(request.percent());
		coupon.setActive(request.active());
		coupon.setExpiresAt(request.expiresAt());
		return DiscountCouponResponse.from(couponRepository.save(coupon));
	}

	public void delete(UUID id) {
		if (!couponRepository.existsById(id)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "İndirim kodu bulunamadı.");
		}
		couponRepository.deleteById(id);
	}

	@Transactional(readOnly = true)
	public int getValidPercent(String code) {
		if (code == null || code.isBlank()) return 0;
		DiscountCoupon coupon = couponRepository.findByCodeIgnoreCaseAndActiveTrue(normalizeCode(code))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"İndirim kodu geçerli değil veya kullanımda değil."));
		if (coupon.getExpiresAt() != null && coupon.getExpiresAt().isBefore(Instant.now())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"İndirim kodunun süresi dolmuş.");
		}
		return coupon.getPercent();
	}

	private String normalizeCode(String code) {
		if (code == null) return "";
		return code.trim()
				.replace('ı', 'i')
				.replace('İ', 'i')
				.replace('ğ', 'g').replace('Ğ', 'g')
				.replace('ü', 'u').replace('Ü', 'u')
				.replace('ş', 's').replace('Ş', 's')
				.replace('ö', 'o').replace('Ö', 'o')
				.replace('ç', 'c').replace('Ç', 'c')
				.replaceAll("\\s+", "")
				.toUpperCase(Locale.forLanguageTag("tr-TR"));
	}
}
