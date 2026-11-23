package com.devsy.bsco.service;

import com.devsy.bsco.dto.ContactMessageRequest;
import com.devsy.bsco.dto.ContactMessageResponse;
import com.devsy.bsco.dto.CustomerContactMessageResponse;
import com.devsy.bsco.model.ContactMessage;
import com.devsy.bsco.repository.ContactMessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class ContactMessageService {
	private final ContactMessageRepository contactMessageRepository;
	private final NotificationService notificationService;
	private final EmailService emailService;

	public CustomerContactMessageResponse create(ContactMessageRequest request) {
		ContactMessage message = new ContactMessage();
		message.setName(request.name().trim());
		message.setEmail(request.email().trim().toLowerCase(java.util.Locale.ROOT));
		message.setMessage(request.message().trim());
		return create(message);
	}

	public CustomerContactMessageResponse createForUser(com.devsy.bsco.model.User user, ContactMessageRequest request) {
		ContactMessage message = new ContactMessage();
		message.setUser(user);
		message.setName(request.name().trim());
		message.setEmail(request.email().trim().toLowerCase(java.util.Locale.ROOT));
		message.setMessage(request.message().trim());
		return create(message);
	}

	private CustomerContactMessageResponse create(ContactMessage message) {
		ContactMessage saved = contactMessageRepository.save(message);
		notificationService.createForAdmin("MESSAGE", "Yeni mesaj",
				message.getName() + " size bir mesaj gönderdi.",
				"/admin?tab=moderation&section=messages&messageId=" + saved.getId());
		emailService.sendContactConfirmation(
				message.getEmail(), message.getName(), message.getMessage());
		return CustomerContactMessageResponse.from(saved);
	}

	@Transactional(readOnly = true)
	public List<ContactMessageResponse> findAll() {
		return contactMessageRepository.findAllByOrderByCreatedAtDesc().stream()
				.map(ContactMessageResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public List<CustomerContactMessageResponse> findMine(com.devsy.bsco.model.User user) {
		return contactMessageRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
				.map(CustomerContactMessageResponse::from)
				.toList();
	}

	public ContactMessageResponse setRead(UUID id, boolean read) {
		ContactMessage message = findById(id);
		message.setRead(read);
		return ContactMessageResponse.from(contactMessageRepository.save(message));
	}

	public void delete(UUID id) {
		contactMessageRepository.delete(findById(id));
	}

	public ContactMessageResponse reply(UUID id, String reply) {
		ContactMessage message = findById(id);
		if (reply == null || reply.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Yanıt boş olamaz.");
		}
		message.setReply(reply.trim());
		message.setRead(true);
		ContactMessage saved = contactMessageRepository.save(message);
		if (message.getUser() != null) {
			notificationService.createForUser(message.getUser(), "SUPPORT_REPLY",
					"Talebinize yanıt geldi", reply.trim(),
					"/hesabim?tab=messages&messageId=" + saved.getId());
		}
		emailService.sendSupportReply(saved.getEmail(), saved.getName(), saved.getMessage(), reply.trim());
		return ContactMessageResponse.from(saved);
	}

	private ContactMessage findById(UUID id) {
		return contactMessageRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contact message not found"));
	}
}
