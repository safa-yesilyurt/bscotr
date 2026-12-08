package com.devsy.bsco.model;

public enum PaymentMethod {
	BANK_TRANSFER,
	// Retained so previously stored orders can still be read; checkout rejects this legacy value.
	CASH_ON_DELIVERY
}
