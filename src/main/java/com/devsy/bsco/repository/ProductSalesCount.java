package com.devsy.bsco.repository;

import java.util.UUID;

public interface ProductSalesCount {
	UUID getProductId();
	Long getUnitsSold();
}
