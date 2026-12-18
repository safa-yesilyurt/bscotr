package com.devsy.bsco.config;

import com.devsy.bsco.model.Product;
import com.devsy.bsco.model.Role;
import com.devsy.bsco.model.SiteContent;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.ProductRepository;
import com.devsy.bsco.repository.SiteContentRepository;
import com.devsy.bsco.repository.UserRepository;
import com.devsy.bsco.service.MediaStorageService;
import com.devsy.bsco.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Component
@RequiredArgsConstructor
public class Initializer implements ApplicationRunner {
	private static final UUID SITE_CONTENT_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
	private static final List<String> SIZES = List.of("36", "38", "40", "42", "44");
	private static final UUID PREVIOUS_HERO_IMAGE_ID = UUID.fromString("20000000-0000-4000-8000-000000000003");
	private static final UUID HERO_IMAGE_ID = UUID.fromString("20000000-0000-4000-8000-000000000001");
	private static final UUID ATELIER_IMAGE_ID = UUID.fromString("20000000-0000-4000-8000-000000000002");
	private static final UUID ABOUT_IMAGE_ID = UUID.fromString("20000000-0000-4000-8000-000000000110");
	private static final String ABOUT_IMAGE_EXTENSION = ".jpg";
	private static final List<String> PREVIOUS_ABOUT_IMAGE_URLS = List.of(
			"/media/20000000-0000-4000-8000-000000000108.jpg",
			"/media/20000000-0000-4000-8000-000000000108.png");
	private static final List<Integer> RETIRED_PRODUCT_IMAGE_NUMBERS = List.of(105, 106, 107);
	private static final List<DefaultFaq> DEFAULT_FAQ = List.of(
			new DefaultFaq("Siparişimle ilgili destek için size nasıl ulaşabilirim?",
					"WhatsApp üzerinden sipariş numaranızla birlikte talebinizi iletin. Konuyu daha hızlı inceleyebilmemiz için mesajınıza sipariş numaranızı ekleyin."),
			new DefaultFaq("Hangi ödeme yöntemlerini kullanabilirim?",
					"Şu anda havale / EFT ile ödeme kabul ediyoruz. Bu yöntemde %5 indirim uygulanır; ödeme ve hesap bilgilerini sipariş sırasında ve Hesabım > Siparişlerim bölümünde görebilirsiniz."),
			new DefaultFaq("Siparişimi nasıl takip edebilirim?",
					"Siparişiniz kargoya verildiğinde takip numaranız e-posta adresinize gönderilir. Takip kodunu Hesabım > Siparişlerim bölümünde de görüntüleyebilirsiniz."),
			new DefaultFaq("İade ve değişim koşulları nelerdir?",
					"Tasarımlarımızın özel dikim ve siparişe göre hazırlanan ürünlerden oluşması nedeniyle iade kabul edemiyoruz. Değişim talebiniz için WhatsApp üzerinden bize ulaşın."),
			new DefaultFaq("Beden seçerken nelere dikkat etmeliyim?",
					"Her ürünün sayfasındaki beden ve stok seçeneklerini kontrol edin. Beden konusunda kararsız kalırsanız WhatsApp üzerinden bize danışabilirsiniz."));
	private static final List<DefaultProduct> DEFAULT_PRODUCTS = List.of(
			new DefaultProduct("Ivory Enigma", "İpeksi saten ve zarif dantel, gecenin yalın imzası.",
					"18400.00", 101, List.of("Éclat", "Apolline", "Aveline", "Aurelia Pearl Gown"),
					"Fildişi tonundaki saten kumaşı ve zarif dantel işlemeleriyle özel gecelere zamansız bir şıklık katar."),
			new DefaultProduct("Midnight Muse", "El işçiliği boncuklar, ışıldayan ve güçlü bir siluet.",
					"21900.00", 102, List.of("Minuit", "Isabeau", "Vesper", "Nocturne Beaded Dress"),
					"Mocha tonları, ışıltılı boncuk işlemeleri ve omuzları vurgulayan kesimiyle gecenin güçlü siluetini oluşturur."),
			new DefaultProduct("Velvet Allure", "Akışkan drapeler ve kusursuz kesimle modern bir duruş.",
					"16900.00", 103, List.of("Velours", "Victoire", "Solenne", "Élan Draped Gown"),
					"Sade ve akıcı formu, yumuşak drapeleriyle birleşerek modern davet stiline yalın bir zarafet kazandırır."),
			new DefaultProduct("Sage Reverie", "İnce tül katmanlarıyla sofistike, özgün bir görünüm.",
					"24500.00", 104, List.of("Désir", "Céleste", "Serein", "Sage Étoile Gown"),
					"Zeytin yeşili tül ve ince işleme detayları, yere uzanan peleriniyle özgün ve etkileyici bir görünüm sunar."));

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final Environment environment;
	private final ProductRepository productRepository;
	private final SiteContentRepository siteContentRepository;
	private final MediaStorageService mediaStorageService;
	private final ObjectMapper objectMapper;

	@Value("${app.media.upload-dir:uploads}")
	private String uploadDirectory;

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (environment.acceptsProfiles(Profiles.of("prod"))) {
			validateProductionConfiguration();
		}
		boolean localProfile = environment.acceptsProfiles(Profiles.of("local"));
		long existingAdmins = userRepository.countByRole(Role.ADMIN);
		if (existingAdmins > 1) {
			throw new IllegalStateException("Only one admin account is supported. Remove extra admin accounts before starting.");
		}
		if (existingAdmins == 1) {
			initializeCatalog();
			return;
		}

		String email = required(localProfile ? "app.local-admin.email" : "ADMIN_EMAIL")
				.trim().toLowerCase(Locale.ROOT);
		String password = required(localProfile ? "app.local-admin.password" : "ADMIN_PASSWORD");
		if (password.length() < 8 || password.length() > 72) {
			throw new IllegalStateException("ADMIN_PASSWORD must be between 8 and 72 characters.");
		}
		if (userRepository.existsByEmail(email)) {
			throw new IllegalStateException("ADMIN_EMAIL is already assigned to a non-admin user.");
		}

		User admin = new User();
		admin.setEmail(email);
		admin.setPasswordHash(passwordEncoder.encode(password));
		admin.setRole(Role.ADMIN);
		admin.setName(localProfile
				? required("app.local-admin.name")
				: environment.getProperty("ADMIN_NAME", "Store"));
		admin.setSurname(localProfile
				? environment.getProperty("app.local-admin.surname", "Administrator")
				: environment.getProperty("ADMIN_SURNAME", "Administrator"));
		admin.setTelephoneNumber(localProfile
				? environment.getProperty("app.local-admin.telephone-number", "+900000000000")
				: environment.getProperty("ADMIN_TELEPHONE_NUMBER", "+900000000000"));
		admin.setAddress(localProfile
				? environment.getProperty("app.local-admin.address", "Not provided")
				: environment.getProperty("ADMIN_ADDRESS", "Not provided"));
		admin.setCity(environment.getProperty("ADMIN_CITY", "İstanbul"));
		admin.setDistrict(environment.getProperty("ADMIN_DISTRICT", "Belirtilmedi"));
		admin.setPostalCode(environment.getProperty("ADMIN_POSTAL_CODE", "00000"));
		userRepository.save(admin);
		initializeCatalog();
	}

	private void validateProductionConfiguration() {
		String jwtSecret = required("JWT_SECRET");
		if (jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32 || isPlaceholderSecret(jwtSecret)) {
			throw new IllegalStateException("JWT_SECRET must be a non-placeholder secret of at least 32 bytes.");
		}

		String databasePassword = required("DB_PASSWORD");
		if (databasePassword.length() < 16 || isPlaceholderSecret(databasePassword)) {
			throw new IllegalStateException("DB_PASSWORD must be a non-placeholder secret of at least 16 characters.");
		}

		String adminPassword = required("ADMIN_PASSWORD");
		if (adminPassword.length() < 8 || adminPassword.length() > 72 || isPlaceholderSecret(adminPassword)) {
			throw new IllegalStateException("ADMIN_PASSWORD must be a non-placeholder secret of 8 to 72 characters.");
		}

		validatePublicHttpsUrl(required("APP_BASE_URL"), "APP_BASE_URL");

		for (String origin : required("CORS_ALLOWED_ORIGINS").split(",")) {
			validatePublicHttpsUrl(origin.trim(), "CORS_ALLOWED_ORIGINS");
		}

		validateProductionEmail(required("ADMIN_EMAIL"), "ADMIN_EMAIL");

		if (Boolean.parseBoolean(environment.getProperty("MAIL_ENABLED", "false"))) {
			String mailHost = required("MAIL_HOST").trim().toLowerCase(Locale.ROOT);
			if (mailHost.equals("localhost") || mailHost.endsWith(".localhost")
					|| mailHost.endsWith(".test") || mailHost.endsWith(".example")
					|| mailHost.equals("example.com") || mailHost.endsWith(".example.com")
					|| mailHost.equals("your-domain.com") || mailHost.endsWith(".your-domain.com")) {
				throw new IllegalStateException("MAIL_HOST must be a public SMTP host.");
			}
			validateProductionEmail(required("MAIL_FROM"), "MAIL_FROM");
			if (Boolean.parseBoolean(environment.getProperty("MAIL_SMTP_AUTH", "true"))) {
				required("MAIL_USERNAME");
				required("MAIL_PASSWORD");
			}
		}
	}

	private boolean isPlaceholderSecret(String value) {
		String normalized = value.toLowerCase(Locale.ROOT);
		return normalized.contains("replace-with") || normalized.contains("change-me")
				|| normalized.contains("changeme") || normalized.contains("your-secret")
				|| normalized.contains("password123");
	}

	private void validateProductionEmail(String value, String propertyName) {
		String email = value.trim().toLowerCase(Locale.ROOT);
		int atIndex = email.lastIndexOf('@');
		String domain = atIndex < 0 ? "" : email.substring(atIndex + 1);
		if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
				|| domain.equals("localhost") || domain.endsWith(".localhost")
				|| domain.equals("127.0.0.1") || domain.equals("0.0.0.0")
				|| domain.endsWith(".test") || domain.endsWith(".example")
				|| domain.equals("example.com") || domain.equals("example.org")
				|| domain.endsWith(".example.com") || domain.endsWith(".example.org")
				|| domain.endsWith(".example.net") || domain.equals("your-domain.com")
				|| domain.endsWith(".your-domain.com")) {
			throw new IllegalStateException(propertyName + " must be a real production email address.");
		}
	}

	private void validatePublicHttpsUrl(String value, String propertyName) {
		try {
			URI uri = URI.create(value);
			String host = uri.getHost();
			if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null
					|| host.equalsIgnoreCase("localhost") || host.equals("127.0.0.1")
					|| host.equals("0.0.0.0") || host.equals("::1") || host.equals("[::1]")
					|| host.endsWith(".localhost")
					|| host.endsWith(".test") || host.endsWith(".example")
					|| host.equalsIgnoreCase("example.com") || host.equalsIgnoreCase("example.org")
					|| host.equalsIgnoreCase("example.net") || host.equalsIgnoreCase("your-domain.com")
					|| host.endsWith(".your-domain.com") || uri.getRawUserInfo() != null
					|| uri.getRawQuery() != null || uri.getRawFragment() != null
					|| (propertyName.equals("CORS_ALLOWED_ORIGINS") && !uri.getPath().isEmpty())) {
				throw new IllegalStateException(propertyName + " must use a public HTTPS URL.");
			}
		} catch (IllegalArgumentException exception) {
			throw new IllegalStateException(propertyName + " must be a valid public HTTPS URL.", exception);
		}
	}

	private String required(String key) {
		String value = environment.getProperty(key);
		if (value == null || value.isBlank()) {
			throw new IllegalStateException(key + " must be set.");
		}
		return value;
	}

	private void initializeCatalog() {
		copyDefaultImages();
		retireRemovedProducts();
		seedDefaultProducts();
		ensureProductSizeGuideImage();
		seedHomepageContent();
	}

	private void copyDefaultImages() {
		List<String> filenames = new ArrayList<>();
		filenames.add(imageFilename(HERO_IMAGE_ID));
		filenames.add(imageFilename(ATELIER_IMAGE_ID));
		filenames.add(imageFilename(ABOUT_IMAGE_ID, ABOUT_IMAGE_EXTENSION));
		filenames.add(imageFilename(109));
		for (DefaultProduct product : DEFAULT_PRODUCTS) {
			filenames.add(imageFilename(product.imageId()));
		}

		Path directory = Path.of(uploadDirectory).toAbsolutePath().normalize();
		try {
			Files.createDirectories(directory);
			for (String filename : filenames) {
				Path destination = directory.resolve(filename);
				if (Files.exists(destination)) {
					continue;
				}
				try (var image = Initializer.class.getResourceAsStream("/default-media/" + filename)) {
					if (image == null) {
						throw new IllegalStateException("Missing packaged default image: " + filename);
					}
					Files.copy(image, destination);
				}
			}
		} catch (IOException exception) {
			throw new IllegalStateException("Could not initialize default product images.", exception);
		}
	}

	private void retireRemovedProducts() {
		Path directory = Path.of(uploadDirectory).toAbsolutePath().normalize();
		try {
			for (int imageNumber : RETIRED_PRODUCT_IMAGE_NUMBERS) {
				for (String imageUrl : List.of(imageUrl(imageNumber), "/media/" + (imageNumber - 100) + ".jpg")) {
					productRepository.findByImageUrl(imageUrl).ifPresent(product -> {
						product.setActive(false);
						productRepository.save(product);
					});
				}
				Files.deleteIfExists(directory.resolve(imageFilename(imageNumber)));
				Files.deleteIfExists(directory.resolve((imageNumber - 100) + ".jpg"));
			}
		} catch (IOException exception) {
			throw new IllegalStateException("Could not remove retired default product images.", exception);
		}
	}

	private void seedDefaultProducts() {
		for (DefaultProduct source : DEFAULT_PRODUCTS) {
			String imageUrl = imageUrl(source.imageId());
			List<String> images = List.of(imageUrl, ProductService.PRODUCT_SIZE_GUIDE_IMAGE);
			var existing = productRepository.findByImageUrl(imageUrl);
			if (existing.isPresent()) {
				Product product = existing.get();
				boolean changed = false;
				if (source.previousNames().contains(product.getName())) {
					product.setName(source.name());
					changed = true;
				}
				if (product.getDescription().equals(source.legacyDescription())) {
					product.setDescription(source.description());
					changed = true;
				}
				if (!product.getImages().equals(images)) {
					product.setImages(images);
					changed = true;
				}
				if (changed) {
					productRepository.save(product);
				}
				continue;
			}
			if (productRepository.existsByName(source.name())) continue;
			Product product = new Product();
			product.setName(source.name());
			product.setDescription(source.description());
			product.setPrice(new BigDecimal(source.price()));
			product.setImages(images);
			Map<String, Integer> stocks = new LinkedHashMap<>();
			for (String size : SIZES) {
				stocks.put(size, ThreadLocalRandom.current().nextInt(2, 9));
			}
			product.setSizesAndStocks(stocks);
			productRepository.save(product);
		}
	}

	private void ensureProductSizeGuideImage() {
		for (Product product : productRepository.findAll()) {
			LinkedHashSet<String> uniqueImages = new LinkedHashSet<>(product.getImages().stream()
					.filter(image -> !image.equalsIgnoreCase(ProductService.PRODUCT_SIZE_GUIDE_IMAGE)
							&& mediaStorageService.isStoredMediaUrl(image))
					.toList());
			uniqueImages.add(ProductService.PRODUCT_SIZE_GUIDE_IMAGE);
			List<String> images = List.copyOf(uniqueImages);
			if (!product.getImages().equals(images)) {
				product.setImages(images);
				productRepository.save(product);
			}
		}
	}

	private void seedHomepageContent() {
		SiteContent content = siteContentRepository.findById(SITE_CONTENT_ID).orElseGet(() -> {
			SiteContent created = new SiteContent();
			created.setId(SITE_CONTENT_ID);
			created.setContentJson("{}");
			return created;
		});

		try {
			JsonNode stored = objectMapper.readTree(content.getContentJson());
			if (!(stored instanceof ObjectNode root)) {
				throw new IllegalStateException("Stored site content must be a JSON object.");
			}
			boolean heroChanged = ensureImage(root, "hero", HERO_IMAGE_ID);
			boolean atelierChanged = ensureImage(root, "atelier", ATELIER_IMAGE_ID);
			boolean aboutChanged = ensureImage(root, "about", ABOUT_IMAGE_ID, ABOUT_IMAGE_EXTENSION);
			boolean faqChanged = ensureDefaultFaq(root);
			if (heroChanged || atelierChanged || aboutChanged || faqChanged) {
				content.setContentJson(objectMapper.writeValueAsString(root));
				siteContentRepository.save(content);
			}
		} catch (JacksonException exception) {
			throw new IllegalStateException("Could not initialize default homepage images.", exception);
		}
	}

	private boolean ensureDefaultFaq(ObjectNode root) {
		JsonNode faqNode = root.get("faq");
		ObjectNode faq = faqNode instanceof ObjectNode objectNode ? objectNode : root.putObject("faq");
		JsonNode items = faq.get("items");
		if (items instanceof ArrayNode arrayNode && arrayNode.size() > 0) {
			return false;
		}

		ArrayNode defaultItems = faq.putArray("items");
		for (DefaultFaq source : DEFAULT_FAQ) {
			ObjectNode item = defaultItems.addObject();
			item.put("question", source.question());
			item.put("answer", source.answer());
		}
		return true;
	}

	private boolean ensureImage(ObjectNode root, String section, UUID imageId) {
		return ensureImage(root, section, imageId, ".jpg");
	}

	private boolean ensureImage(ObjectNode root, String section, UUID imageId, String extension) {
		JsonNode sectionNode = root.get(section);
		ObjectNode sectionObject;
		if (sectionNode instanceof ObjectNode objectNode) {
			sectionObject = objectNode;
		} else {
			sectionObject = root.putObject(section);
		}
		JsonNode currentImage = sectionObject.get("imageUrl");
		if ("hero".equals(section) && currentImage != null && currentImage.isTextual()
				&& imageUrl(PREVIOUS_HERO_IMAGE_ID).equals(currentImage.asText())) {
			sectionObject.put("imageUrl", imageUrl(imageId, extension));
			return true;
		}
		if ("about".equals(section) && currentImage != null && currentImage.isTextual()
				&& PREVIOUS_ABOUT_IMAGE_URLS.contains(currentImage.asText())) {
			sectionObject.put("imageUrl", imageUrl(imageId, extension));
			return true;
		}
		if (currentImage != null && currentImage.isTextual()
				&& mediaStorageService.isStoredMediaUrl(currentImage.asText())) {
			return false;
		}
		sectionObject.put("imageUrl", imageUrl(imageId, extension));
		return true;
	}

	private String imageUrl(UUID imageId) {
		return "/media/" + imageFilename(imageId);
	}

	private String imageUrl(UUID imageId, String extension) {
		return "/media/" + imageFilename(imageId, extension);
	}

	private String imageFilename(UUID imageId) {
		return imageId + ".jpg";
	}

	private String imageFilename(UUID imageId, String extension) {
		return imageId + extension;
	}

	private String imageUrl(int imageNumber) {
		return imageUrl(UUID.fromString("20000000-0000-4000-8000-" + String.format("%012d", imageNumber)));
	}

	private String imageFilename(int imageNumber) {
		return imageFilename(UUID.fromString("20000000-0000-4000-8000-" + String.format("%012d", imageNumber)));
	}

	private record DefaultProduct(String name, String description, String price, int imageNumber,
			List<String> previousNames, String legacyDescription) {
		private UUID imageId() {
			return UUID.fromString("20000000-0000-4000-8000-" + String.format("%012d", imageNumber));
		}
	}

	private record DefaultFaq(String question, String answer) {
	}
}
