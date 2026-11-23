package com.devsy.bsco.dto;

import com.devsy.bsco.model.ContactMessage;

import java.time.Instant;
import java.util.UUID;

public record CustomerContactMessageResponse(
		UUID id,
		String message,
		String reply,
		Instant createdAt) {

	public static CustomerContactMessageResponse from(ContactMessage message) {
		return new CustomerContactMessageResponse(
				message.getId(),
				message.getMessage(),
				message.getReply(),
				message.getCreatedAt());
	}
}
