package com.devsy.bsco.model;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "customer_orders")
@Getter
@Setter
@NoArgsConstructor
public class CustomerOrder {
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = true)
	@JoinColumn(name = "user_id", nullable = true)
	private User user;

	@Column(length = 320)
	private String guestEmail;

	@Column(length = 100)
	private String guestName;

	@Column(length = 100)
	private String guestSurname;

	@Column(length = 32)
	private String guestPhone;

	@Column(length = 500)
	private String guestAddress;

	@Column(length = 100)
	private String guestCity;

	@Column(length = 100)
	private String guestDistrict;

	@Column(length = 5)
	private String guestPostalCode;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal totalAmount;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal subtotalAmount;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal discountAmount = BigDecimal.ZERO;

	@Column(precision = 12, scale = 2)
	private BigDecimal bankTransferDiscountAmount = BigDecimal.ZERO;

	@Column(precision = 12, scale = 2)
	private BigDecimal couponDiscountAmount = BigDecimal.ZERO;

	@Column(length = 40)
	private String couponCode;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal deliveryFeeAmount = BigDecimal.ZERO;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30)
	private PaymentMethod paymentMethod;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private OrderStatus status = OrderStatus.NEW;

	@Column(length = 100)
	private String trackingCode;

	@Column(nullable = false, updatable = false)
	private Instant createdAt = Instant.now();

	@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
	@OrderBy("id ASC")
	private List<OrderItem> items = new ArrayList<>();

	public void addItem(OrderItem item) {
		items.add(item);
		item.setOrder(this);
	}
}
