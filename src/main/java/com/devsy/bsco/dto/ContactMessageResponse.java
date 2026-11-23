package com.devsy.bsco.dto;

import com.devsy.bsco.model.ContactMessage;

import java.time.Instant;
import java.util.UUID;

public record ContactMessageResponse(
		UUID id,
		String name,
		String email,
		String message,
		String reply,
		boolean read,
		Instant createdAt) {

	public static ContactMessageResponse from(ContactMessage message) {
		return new ContactMessageResponse(
				message.getId(),
				message.getName(),
				message.getEmail(),
				message.getMessage(),
				message.getReply(),
				message.isRead(),
				message.getCreatedAt());
	}
}
