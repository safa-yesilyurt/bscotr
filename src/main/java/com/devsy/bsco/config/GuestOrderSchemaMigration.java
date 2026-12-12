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
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
@RequiredArgsConstructor
public class GuestOrderSchemaMigration implements ApplicationRunner {
	private final JdbcTemplate jdbcTemplate;

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		jdbcTemplate.execute("ALTER TABLE customer_orders ALTER COLUMN user_id DROP NOT NULL");
	}
}
