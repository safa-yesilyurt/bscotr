package com.devsy.bsco.service;

import com.devsy.bsco.dto.CampaignSendResponse;
import com.devsy.bsco.dto.CampaignTemplateRequest;
import com.devsy.bsco.dto.CampaignTemplateResponse;
import com.devsy.bsco.model.CampaignTemplate;
import com.devsy.bsco.model.Role;
import com.devsy.bsco.repository.CampaignTemplateRepository;
import com.devsy.bsco.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MarketingService {
	private static final long TEMPLATE_ID = 1L;
	private final CampaignTemplateRepository templateRepository;
	private final UserRepository userRepository;
	private final EmailService emailService;

	@Transactional
	public CampaignTemplateResponse getTemplate() {
		return CampaignTemplateResponse.from(templateRepository.findById(TEMPLATE_ID)
				.orElseGet(this::createDefaultTemplate));
	}

	@Transactional
	public CampaignTemplateResponse saveTemplate(CampaignTemplateRequest request) {
		validateButtonUrl(request.buttonUrl());
		boolean hasButtonText = request.buttonText() != null && !request.buttonText().isBlank();
		boolean hasButtonUrl = request.buttonUrl() != null && !request.buttonUrl().isBlank();
		if (hasButtonText != hasButtonUrl) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Buton metni ve bağlantısı birlikte girilmelidir.");
		}
		CampaignTemplate template = templateRepository.findById(TEMPLATE_ID)
				.orElseGet(this::createDefaultTemplate);
		template.setSubject(request.subject().trim());
		template.setHeading(request.heading().trim());
		template.setContent(request.content().trim());
		template.setButtonText(request.buttonText() == null ? "" : request.buttonText().trim());
		template.setButtonUrl(request.buttonUrl() == null ? "" : request.buttonUrl().trim());
		return CampaignTemplateResponse.from(templateRepository.save(template));
	}

	@Transactional
	public CampaignSendResponse sendCampaign() {
		CampaignTemplate template = templateRepository.findById(TEMPLATE_ID)
				.orElseGet(this::createDefaultTemplate);
		var consentingUsers = userRepository.findByRoleAndMarketingEmailsAllowedTrue(Role.CUSTOMER);
		var recipients = consentingUsers.stream()
				.map(user -> {
					if (user.getMarketingUnsubscribeToken() == null) {
						user.setMarketingUnsubscribeToken(UUID.randomUUID().toString());
						userRepository.save(user);
					}
					return new CampaignRecipient(
							user.getEmail(),
							user.getName(),
							user.getMarketingUnsubscribeToken());
				})
				.toList();
		if (!recipients.isEmpty()) {
			CampaignTemplateRequest emailContent = new CampaignTemplateRequest(
					template.getSubject(),
					template.getHeading(),
					template.getContent(),
					template.getButtonText(),
					template.getButtonUrl());
			emailService.sendCampaignBatchAsync(emailContent, recipients);
		}
		return new CampaignSendResponse(recipients.size());
	}

	@Transactional
	public void unsubscribe(String token) {
		var user = userRepository.findByMarketingUnsubscribeToken(token)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
						"Abonelik bağlantısı geçersiz veya daha önce kullanılmış."));
		user.setMarketingEmailsAllowed(false);
		user.setMarketingUnsubscribeToken(null);
		user.setMarketingConsentAt(null);
		userRepository.save(user);
	}

	private CampaignTemplate createDefaultTemplate() {
		CampaignTemplate template = new CampaignTemplate();
		template.setId(TEMPLATE_ID);
		template.setSubject("BSCO | Yeni koleksiyon sizi bekliyor");
		template.setHeading("Yeni sezonla tanışın.");
		template.setContent("BSCO dünyasındaki yenilikleri ve size özel fırsatları keşfedin.");
		template.setButtonText("KOLEKSİYONU KEŞFET");
		template.setButtonUrl("https://bsco.tr/collection");
		return templateRepository.save(template);
	}

	private void validateButtonUrl(String value) {
		if (value == null || value.isBlank()) return;
		try {
			URI uri = URI.create(value.trim());
			if (!("https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme()))
					|| uri.getHost() == null) {
				throw new IllegalArgumentException("Invalid campaign URL");
			}
		} catch (IllegalArgumentException exception) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Kampanya butonu için geçerli bir http veya https bağlantısı girin.");
		}
	}
}
