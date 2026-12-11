package com.devsy.bsco.repository;

import com.devsy.bsco.model.DiscountCoupon;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface DiscountCouponRepository extends JpaRepository<DiscountCoupon, UUID> {
	Optional<DiscountCoupon> findByCodeIgnoreCaseAndActiveTrue(String code);
	boolean existsByCodeIgnoreCase(String code);
}
