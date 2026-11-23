package com.devsy.bsco.dto;

import java.math.BigDecimal;

public record AdminDashboardResponse(
		long activeProducts,
		long totalProducts,
		long totalUsers,
		long totalOrders,
		BigDecimal totalRevenue,
		long unreadMessages) {
}
