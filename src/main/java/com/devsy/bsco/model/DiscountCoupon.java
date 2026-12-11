package com.devsy.bsco.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "discount_coupons")
@Getter
@Setter
@NoArgsConstructor
public class DiscountCoupon {
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(nullable = false, unique = true, length = 40)
	private String code;

	@Column(nullable = false)
	private int percent;

	@Column(nullable = false)
	private boolean active = true;

	private Instant expiresAt;

	@Column(nullable = false, updatable = false)
	private Instant createdAt = Instant.now();
}
