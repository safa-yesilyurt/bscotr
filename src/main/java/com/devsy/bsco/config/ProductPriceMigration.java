package com.devsy.bsco.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@RequiredArgsConstructor
public class ProductPriceMigration implements ApplicationRunner {
	private static final String VERSION = "product-price-discount-price-v1";

	private final JdbcTemplate jdbcTemplate;

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		jdbcTemplate.execute("""
				CREATE TABLE IF NOT EXISTS app_schema_migrations (
					version VARCHAR(100) PRIMARY KEY,
					applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
				)
				""");
		if (jdbcTemplate.queryForObject(
				"SELECT COUNT(*) FROM app_schema_migrations WHERE version = ?", Integer.class, VERSION) > 0) {
			return;
		}

		Integer legacyColumnCount = jdbcTemplate.queryForObject("""
				SELECT COUNT(*) FROM information_schema.columns
				WHERE table_name = 'products' AND column_name = 'original_price'
				""", Integer.class);
		if (legacyColumnCount != null && legacyColumnCount > 0) {
			jdbcTemplate.update("""
					UPDATE products
					SET discount_price = price, price = original_price
					WHERE original_price IS NOT NULL AND original_price > price
					""");
		}
		jdbcTemplate.update("INSERT INTO app_schema_migrations (version) VALUES (?)", VERSION);
	}
}
