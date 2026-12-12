package com.devsy.bsco.service;

import com.devsy.bsco.dto.CampaignTemplateRequest;
import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class EmailService {
	private static final Logger logger = LoggerFactory.getLogger(EmailService.class);
	private static final Pattern EMAIL_PATTERN = Pattern.compile(
			"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$");

	private final JavaMailSender mailSender;

	@Value("${app.mail.enabled:false}")
	private boolean enabled;

	@Value("${app.mail.from:noreply@localhost}")
	private String from;

	@Value("${app.mail.base-url:http://localhost:5173}")
	private String baseUrl;

	@Async("mailTaskExecutor")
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

	public boolean sendPasswordReset(String recipient, String name, String resetLink) {
		return sendHtml(recipient, "BSCO | Şifre yenileme talebiniz",
				passwordResetEmail(name, resetLink));
	}

	@Async("mailTaskExecutor")
	public void sendPasswordResetAsync(String recipient, String name, String resetLink) {
		sendPasswordReset(recipient, name, resetLink);
	}

	@Async("mailTaskExecutor")
	public void sendShipmentUpdateAsync(String recipient, String name, String trackingCode) {
		sendHtml(recipient, "BSCO | Siparişiniz kargoya verildi",
				brandedEmail("SİPARİŞ BİLGİSİ", "Siparişiniz yola çıktı.",
						"Merhaba " + escape(name) + ", siparişiniz kargo firmasına teslim edildi. "
								+ "Paketinizi aşağıdaki takip koduyla takip edebilirsiniz.",
						null, null,
						"KARGO TAKİP KODU  " + escape(trackingCode)));
	}

	@Async("mailTaskExecutor")
	public void sendFavoritePriceDropAsync(String recipient, String name, String productName, String productUrl) {
		sendHtml(recipient, "BSCO | Favoriniz indirime girdi",
				brandedEmail("FAVORİLERİNİZDEN", "Beklediğiniz indirim geldi.",
						"Merhaba " + escape(name) + ", favorilerinizdeki <strong>" + escape(productName)
								+ "</strong> ürünü şimdi daha avantajlı bir fiyatla sizi bekliyor.",
						"ÜRÜNÜ KEŞFET", productUrl, "Favorilerinizdeki ürünler için fiyatları takip ediyoruz."));
	}

	@Async("mailTaskExecutor")
	public void sendFavoriteRestockAsync(String recipient, String name, String productName, String productUrl) {
		sendHtml(recipient, "BSCO | Favori ürününüz yeniden stokta",
				brandedEmail("FAVORİLERİNİZDEN", "Favori ürününüz geri döndü.",
						"Merhaba " + escape(name) + ", favorilerinizdeki <strong>" + escape(productName)
								+ "</strong> ürünü yeniden stokta. Tükenmeden göz atabilirsiniz.",
						"ÜRÜNÜ İNCELE", productUrl, "Ürün stokları tükenmeden önce beden seçiminizi yapabilirsiniz."));
	}

	@Async("mailTaskExecutor")
	public void sendCampaignBatchAsync(
			CampaignTemplateRequest template,
			List<CampaignRecipient> recipients) {
		for (CampaignRecipient recipient : recipients) {
			String unsubscribeUrl = absoluteUrl("/unsubscribe?token=" + recipient.unsubscribeToken());
			String content = escape(template.content().trim().replace("\r\n", "\n"))
					.replace("\n", "<br>");
			String action = template.buttonText() == null || template.buttonText().isBlank()
					? null : template.buttonText();
			String actionUrl = template.buttonUrl() == null || template.buttonUrl().isBlank()
					? null : template.buttonUrl();
			String html = brandedEmail("BSCO'DAN", template.heading(), content,
					action, actionUrl, null)
					.replace("<p style=\"margin:0;font-size:11px;line-height:1.7;color:#81786f\">"
									+ "Bu e-posta BSCO tarafından otomatik olarak gönderilmiştir.</p>",
							"<p style=\"margin:0 0 12px;font-size:10px;color:#8b8176\">"
									+ "Kampanya e-postalarını almak istemiyorsanız "
									+ "<a href=\"" + unsubscribeUrl + "\" style=\"color:#6b4c3b\">abonelikten çıkabilirsiniz</a>."
									+ "</p><p style=\"margin:0;font-size:11px;line-height:1.7;color:#81786f\">"
									+ "Bu e-posta BSCO tarafından otomatik olarak gönderilmiştir.</p>");
			sendHtml(recipient.email(), template.subject(), html);
		}
	}

	private String passwordResetEmail(String name, String resetLink) {
		String safeLink = absoluteUrl(resetLink);
		return """
				<!doctype html>
				<html lang="tr">
				<head>
				  <meta name="viewport" content="width=device-width, initial-scale=1.0">
				  <meta name="color-scheme" content="light">
				  <meta name="supported-color-schemes" content="light">
				  <style>:root{color-scheme:light;supported-color-schemes:light}html,body{color-scheme:light!important;-webkit-text-size-adjust:100%!important;background-color:#ffffff!important}@media(max-width:480px){html,body,table{width:100%!important}.email-td{padding-left:48px!important;padding-right:48px!important}}@media(prefers-color-scheme:dark){html,body,table,td{background-color:#ffffff!important;color:#171615!important}}</style>
				</head>
				<body bgcolor="#ffffff" style="margin:0;padding:0;background:#ffffff !important;background-color:#ffffff !important;font-family:Arial,Helvetica,sans-serif;color:#171615 !important">
				  <table role="presentation" width="640" cellspacing="0" cellpadding="0" bgcolor="#ffffff" style="width:640px;max-width:100%;margin:0 auto;background:#ffffff !important;border:0">
				    <tr><td class="email-td" bgcolor="#ffffff" style="padding:28px 48px;background:#ffffff !important;border-bottom:1px solid #e8e2d9">
				      <span style="display:block;margin:0;padding:0;text-align:left;font-family:Georgia,serif;font-size:25px;letter-spacing:5px;color:#332b24">BSCO</span>
				    </td></tr>
				    <tr><td class="email-td" bgcolor="#ffffff" style="padding:30px 48px 32px;background:#ffffff !important">
				      <p style="margin:0 0 10px;font-size:11px;font-weight:bold;letter-spacing:2px;color:#9a6b4c">HESAP GÜVENLİĞİ</p>
				      <h1 style="margin:0 0 18px;font-family:Georgia,serif;font-size:34px;font-weight:normal;line-height:1.2;color:#29241f">Şifre yenileme<br>talebiniz alındı.</h1>
				      <p style="margin:0;font-size:15px;line-height:1.8;color:#514a43">Merhaba {{NAME}}, BSCO hesabınızın şifresini yenilemek için talepte bulundunuz. Yeni şifrenizi belirlemek için aşağıdaki güvenli düğmeyi kullanabilirsiniz.</p>
				      <div style="margin:30px 0">
				        <a href="{{RESET_LINK}}" style="display:inline-block;padding:16px 25px;background:#332b24;color:#fff;text-decoration:none;font-size:13px;font-weight:bold;letter-spacing:.5px">ŞİFREMİ YENİLE&nbsp; →</a>
				      </div>
				      <div style="padding:16px 18px;background:#f7f5f1 !important;border-left:3px solid #80624f">
				        <p style="margin:0 0 5px;font-size:12px;font-weight:bold;color:#51483f">Güvenlik notu</p>
				        <p style="margin:0;font-size:12px;line-height:1.7;color:#625b54">Bu bağlantı 30 dakika içinde sona erer ve yalnızca bir kez kullanılabilir. Bu talebi siz oluşturmadıysanız e-postayı dikkate almayabilirsiniz; şifreniz değişmez.</p>
				      </div>
				    </td></tr>
				    <tr><td class="email-td" bgcolor="#ffffff" style="padding:40px 48px 30px;background:#ffffff !important;border-top:1px solid #e8e2d9">
				      <p style="margin:0;font-size:11px;line-height:1.7;color:#9a9188">Bu e-posta BSCO tarafından otomatik olarak gönderilmiştir. Güvenliğiniz için şifrenizi kimseyle paylaşmayın.</p>
				    </td></tr>
				  </table>
				</body>
				</html>
				""".replace("{{NAME}}", escape(name))
				.replace("{{RESET_LINK}}", safeLink);
	}

	private String brandedEmail(
			String eyebrow,
			String heading,
			String body,
			String buttonText,
			String buttonUrl,
			String detail) {
		String button = buttonText == null || buttonText.isBlank() || buttonUrl == null || buttonUrl.isBlank()
				? ""
				: "<div style=\"margin:30px 0\"><a href=\"" + absoluteUrl(buttonUrl)
						+ "\" style=\"display:inline-block;padding:16px 25px;background:#332b24 !important;color:#fff !important;"
						+ "text-decoration:none;font-size:13px;font-weight:bold;letter-spacing:.5px\">"
						+ escape(buttonText) + " &rarr;</a></div>";
		String detailBlock = detail == null || detail.isBlank() ? ""
				: "<div bgcolor=\"#f7f5f1\" style=\"margin:12px 0 0;padding:16px 18px;background:#f7f5f1 !important;border-left:3px solid #80624f\">"
						+ "<p style=\"margin:0;font-size:12px;line-height:1.9;color:#514a43 !important\">" + detail + "</p></div>";
		return "<!doctype html><html lang=\"tr\"><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\">"
				+ "<meta name=\"color-scheme\" content=\"light\">"
				+ "<meta name=\"supported-color-schemes\" content=\"light\">"
				+ "<style>:root{color-scheme:light;supported-color-schemes:light}html,body{color-scheme:light!important;-webkit-text-size-adjust:100%!important;background-color:#ffffff!important}"
				+ "@media(max-width:480px){html,body,table{width:100%!important}.email-td{padding-left:48px!important;padding-right:48px!important}}"
				+ "@media(prefers-color-scheme:dark){html,body,table,td{background-color:#ffffff!important;color:#171615!important}}</style></head>"
				+ "<body bgcolor=\"#ffffff\" style=\"margin:0;padding:0;background:#ffffff !important;background-color:#ffffff !important;"
				+ "font-family:Arial,Helvetica,sans-serif;color:#171615 !important\">"
				+ "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" "
				+ "bgcolor=\"#ffffff\" style=\"width:640px;max-width:100%;margin:0 auto;background:#ffffff !important;border:0\">"
				+ "<tr><td class=\"email-td\" bgcolor=\"#ffffff\" style=\"padding:28px 48px;background:#ffffff !important;"
				+ "border-bottom:1px solid #e8e2d9\">"
				+ "<span style=\"display:block;margin:0;padding:0;text-align:left;font-family:Georgia,serif;font-size:25px;"
				+ "letter-spacing:5px;color:#332b24\">BSCO</span>"
				+ "</td></tr><tr><td class=\"email-td\" bgcolor=\"#ffffff\" style=\"padding:12px 48px 32px;background:#ffffff !important\">"
				+ "<p style=\"margin:0 0 10px;font-size:11px;font-weight:bold;letter-spacing:2px;color:#9a6b4c !important\">"
				+ escape(eyebrow) + "</p><h1 style=\"margin:0 0 18px;font-family:Georgia,serif;font-size:34px;"
				+ "font-weight:normal;line-height:1.2;color:#29241f !important\">" + escape(heading) + "</h1>"
				+ "<p style=\"margin:0;font-size:15px;line-height:1.8;color:#514a43 !important\">" + body + "</p>"
				+ button + detailBlock
				+ "</td></tr><tr><td class=\"email-td\" bgcolor=\"#ffffff\" style=\"padding:40px 48px 30px;"
				+ "background:#ffffff !important;border-top:1px solid #e8e2d9\">"
				+ "<p style=\"margin:0;font-size:11px;line-height:1.7;color:#81786f !important\">"
				+ "Bu e-posta BSCO tarafından otomatik olarak gönderilmiştir.</p></td></tr></table></body></html>";
	}

	private boolean sendHtml(String recipient, String subject, String html) {
		if (!enabled) {
			logger.warn("E-posta gönderimi devre dışı; mesaj gönderilmedi.");
			return false;
		}
		String normalizedRecipient = normalizeEmailAddress(recipient);
		String normalizedFrom = normalizeEmailAddress(from);
		if (normalizedRecipient == null || normalizedFrom == null) {
			logger.warn("E-posta gönderilmedi; alıcı veya gönderici adresi geçersiz. recipient={}",
					maskEmail(recipient));
			return false;
		}
		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(
					message, MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
					StandardCharsets.UTF_8.name());
			helper.setFrom(normalizedFrom);
			helper.setTo(normalizedRecipient);
			helper.setSubject(subject);
			helper.setText(html, true);
			mailSender.send(message);
			return true;
		} catch (Exception exception) {
			logger.error("E-posta gönderilemedi. recipient={}", maskEmail(normalizedRecipient), exception);
			return false;
		}
	}

	private String normalizeEmailAddress(String address) {
		if (address == null) return null;
		String trimmed = address.trim();
		if (trimmed.isEmpty() || trimmed.indexOf('\n') >= 0 || trimmed.indexOf('\r') >= 0) return null;
		try {
			InternetAddress parsed = new InternetAddress(trimmed, true);
			parsed.validate();
			String plainAddress = parsed.getAddress();
			if (plainAddress == null) return null;
			String normalized = plainAddress.trim().toLowerCase(Locale.ROOT);
			if (!EMAIL_PATTERN.matcher(normalized).matches()) return null;
			return normalized;
		} catch (AddressException exception) {
			return null;
		}
	}

	private String maskEmail(String address) {
		if (address == null) return "[null]";
		String normalized = address.trim();
		int at = normalized.lastIndexOf('@');
		if (at <= 0) return "[invalid]";
		String local = normalized.substring(0, at);
		String visible = local.length() <= 2 ? "*" : local.substring(0, 2) + "***";
		return visible + normalized.substring(at);
	}

	private String layout(String heading, String body, String buttonText, String link) {
		String action = "";
		if (buttonText != null && !buttonText.isBlank()) {
			String href = absoluteUrl(link);
			action = "<p style=\"margin:26px 0 8px\"><a href=\"" + href
					+ "\" style=\"background:#332b24 !important;color:#fff !important;padding:12px 18px;"
					+ "text-decoration:none;border-radius:2px\">"
					+ escape(buttonText) + "</a></p>";
		}
		return layout(heading, body, action);
	}

	private String layout(String heading, String body, String extraText, String ignored, String ignoredToo) {
		String extra = extraText == null ? "" : "<p style=\"margin:20px 0 0;color:#514a43 !important\">" + extraText + "</p>";
		return layout(heading, body, extra);
	}

	private String layout(String heading, String body, String middle) {
		return "<!doctype html><html lang=\"tr\"><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\">"
				+ "<meta name=\"color-scheme\" content=\"light\">"
				+ "<meta name=\"supported-color-schemes\" content=\"light\">"
				+ "<style>:root{color-scheme:light;supported-color-schemes:light}html,body{color-scheme:light!important;-webkit-text-size-adjust:100%!important;background-color:#ffffff!important}"
				+ "@media(max-width:480px){html,body,table{width:100%!important}.email-td{padding-left:48px!important;padding-right:48px!important}}"
				+ "@media(prefers-color-scheme:dark){html,body,table,td{background-color:#ffffff!important;color:#171615!important}}</style></head>"
				+ "<body bgcolor=\"#ffffff\" style=\"margin:0;padding:0;background:#ffffff !important;background-color:#ffffff !important;"
				+ "font-family:Arial,Helvetica,sans-serif;color:#171615 !important\">"
				+ "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" "
				+ "bgcolor=\"#ffffff\" style=\"width:640px;max-width:100%;margin:0 auto;background:#ffffff !important;border:0\">"
				+ "<tr><td class=\"email-td\" bgcolor=\"#ffffff\" style=\"padding:28px 48px;background:#ffffff !important;"
				+ "border-bottom:1px solid #e8e2d9\"><span style=\"display:block;margin:0;padding:0;text-align:left;"
				+ "font-family:Georgia,serif;font-size:25px;"
				+ "letter-spacing:5px;color:#332b24\">BSCO</span></td></tr>"
				+ "<tr><td class=\"email-td\" bgcolor=\"#ffffff\" style=\"padding:30px 48px 32px;background:#ffffff !important\">"
				+ "<h1 style=\"margin:0 0 18px;font-family:Georgia,serif;font-size:30px;font-weight:normal;"
				+ "color:#29241f !important\">" + heading + "</h1>"
				+ "<p style=\"line-height:1.7;color:#514a43 !important\">" + body + "</p>"
				+ middle
				+ "</td></tr><tr><td class=\"email-td\" bgcolor=\"#ffffff\" style=\"padding:40px 48px 30px;"
				+ "background:#ffffff !important;border-top:1px solid #e8e2d9\">"
				+ "<p style=\"font-size:11px;color:#81786f !important\">"
				+ "Bu e-posta BSCO tarafından otomatik olarak gönderilmiştir.</p>"
				+ "</td></tr></table></body></html>";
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
