package com.devsy.bsco.service;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Service
@RequiredArgsConstructor
public class EmailService {
	private final JavaMailSender mailSender;

	@Value("${app.mail.enabled:false}")
	private boolean enabled;

	@Value("${app.mail.from:noreply@localhost}")
	private String from;

	@Value("${app.mail.base-url:http://localhost:5173}")
	private String baseUrl;

	public void sendWelcome(String recipient, String name) {
		sendHtml(recipient, "BSCO hesabınız hazır",
				layout("Hoş geldiniz, " + escape(name),
						"Hesabınız başarıyla oluşturuldu. Siparişlerinizi, favorilerinizi ve bildirimlerinizi hesabınızdan takip edebilirsiniz.",
						"Mağazaya git", "/"));
	}

	public void sendNotification(String recipient, String title, String message, String link) {
		sendHtml(recipient, title,
				layout(escape(title), escape(message),
						"Detayları görüntüle", link));
	}

	public void sendContactConfirmation(String recipient, String name, String message) {
		sendHtml(recipient, "Mesajınız alındı",
				layout("Merhaba " + escape(name),
						"Mesajınızı aldık. Ekibimiz en kısa sürede inceleyip size bu e-posta adresinden yanıt verecek.",
						"Orijinal mesajınız: " + escape(message),
						null, null));
	}

	public void sendSupportReply(String recipient, String name, String originalMessage, String reply) {
		sendHtml(recipient, "Destek talebinize yanıt",
				layout("Merhaba " + escape(name),
						"<strong>Yanıtımız:</strong><br>" + escape(reply),
						"<strong>Gönderdiğiniz mesaj:</strong><br>" + escape(originalMessage),
						null, null));
	}

	private void sendHtml(String recipient, String subject, String html) {
		if (!enabled) {
			return;
		}
		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(
					message, MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
					StandardCharsets.UTF_8.name());
			helper.setFrom(from);
			helper.setTo(recipient);
			helper.setSubject(subject);
			helper.setText(html, true);
			mailSender.send(message);
		} catch (Exception exception) {
			System.err.println("E-posta gönderilemedi: " + exception.getMessage());
		}
	}

	private String layout(String heading, String body, String buttonText, String link) {
		String action = "";
		if (buttonText != null && !buttonText.isBlank()) {
			String href = absoluteUrl(link);
			action = "<p style=\"margin:24px 0\"><a href=\"" + href
					+ "\" style=\"background:#6d28d9;color:#fff;padding:12px 18px;text-decoration:none;border-radius:8px\">"
					+ escape(buttonText) + "</a></p>";
		}
		return layout(heading, body, action);
	}

	private String layout(String heading, String body, String extraText, String ignored, String ignoredToo) {
		String extra = extraText == null ? "" : "<p style=\"color:#374151\">" + extraText + "</p>";
		return layout(heading, body, extra);
	}

	private String layout(String heading, String body, String middle) {
		return "<html><body style=\"margin:0;background:#f5f3ff;font-family:Arial,sans-serif;color:#111827\">"
				+ "<div style=\"max-width:600px;margin:32px auto;background:#fff;border-radius:12px;padding:32px\">"
				+ "<h1 style=\"margin-top:0;font-size:22px;color:#6d28d9\">" + heading + "</h1>"
				+ "<p style=\"line-height:1.6;color:#374151\">" + body + "</p>"
				+ middle
				+ "<hr style=\"border:none;border-top:1px solid #e5e7eb;margin-top:28px\">"
				+ "<p style=\"font-size:12px;color:#9ca3af\">Bu e-posta BSCO tarafından otomatik olarak gönderildi.</p>"
				+ "</div></body></html>";
	}

	private String absoluteUrl(String link) {
		if (link == null || link.isBlank()) {
			return baseUrl;
		}
		if (link.startsWith("http://") || link.startsWith("https://")) {
			return escape(link);
		}
		String root = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
		String path = link.startsWith("/") ? link : "/" + link;
		return escape(root + path);
	}

	private String escape(String value) {
		if (value == null) {
			return "";
		}
		return value.replace("&", "&amp;")
				.replace("<", "&lt;")
				.replace(">", "&gt;")
				.replace("\"", "&quot;");
	}
}
