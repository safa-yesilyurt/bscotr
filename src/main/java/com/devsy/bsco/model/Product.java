package com.devsy.bsco.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
public class Product {
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(nullable = false, length = 200)
	private String name;

	@Column(nullable = false, columnDefinition = "TEXT")
	private String description;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal price;

	@Column(precision = 12, scale = 2)
	private BigDecimal discountPrice;

	@Column(nullable = false, columnDefinition = "boolean default true")
	private boolean active = true;

	@ElementCollection(fetch = FetchType.EAGER)
	@CollectionTable(name = "product_images", joinColumns = @JoinColumn(name = "product_id"))
	@OrderColumn(name = "image_order")
	@Column(name = "image_url", nullable = false, length = 2048)
	private List<String> images = new ArrayList<>();

	@ElementCollection(fetch = FetchType.EAGER)
	@CollectionTable(name = "product_size_stocks", joinColumns = @JoinColumn(name = "product_id"))
	@MapKeyColumn(name = "product_size", nullable = false, length = 30)
	@Column(name = "stock", nullable = false)
	private Map<String, Integer> sizesAndStocks = new HashMap<>();

	public BigDecimal getEffectivePrice() {
		return discountPrice != null && discountPrice.compareTo(price) < 0
				? discountPrice
				: price;
	}
}
