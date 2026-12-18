package com.devsy.bsco.service;

import com.devsy.bsco.dto.ProductRequest;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.repository.FavoriteRepository;
import com.devsy.bsco.repository.ProductRepository;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class ProductService {
	public static final String PRODUCT_SIZE_GUIDE_IMAGE =
			"/media/20000000-0000-4000-8000-000000000109.jpg";

	private final ProductRepository productRepository;
	private final FavoriteRepository favoriteRepository;
	private final MediaStorageService mediaStorageService;
	private final NotificationService notificationService;
	private final EmailService emailService;

	@Transactional(readOnly = true)
	public List<Product> findAll() {
		return productRepository.findAllByActiveTrue();
	}

	@Transactional(readOnly = true)
	public List<Product> findAllForAdmin() {
		return productRepository.findAllByOrderByIdDesc();
	}

	@Transactional(readOnly = true)
	public Product findById(UUID id) {
		return productRepository.findByIdAndActiveTrue(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
	}

	public Product create(ProductRequest request) {
		return productRepository.save(apply(new Product(), request));
	}

	public Product update(UUID id, ProductRequest request) {
		Product product = productRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
		java.math.BigDecimal oldPrice = product.getEffectivePrice();
		java.util.Map<String, Integer> oldStocks = new java.util.HashMap<>(product.getSizesAndStocks());
		boolean wasActive = product.isActive();
		Product saved = productRepository.save(apply(product, request));
		List<com.devsy.bsco.model.Favorite> favorites = favoriteRepository.findByProductId(id);
		String productLink = "/collection?productId=" + saved.getId();
		for (com.devsy.bsco.model.Favorite favorite : favorites) {
			boolean priceChanged = oldPrice.compareTo(saved.getEffectivePrice()) != 0;
			if (priceChanged) {
				notificationService.createForUserInApp(favorite.getUser(), "PRICE_CHANGED",
						"Favori ürünün fiyatı değişti",
						saved.getName() + " ürününün yeni fiyatı " + saved.getEffectivePrice() + " TL.",
						productLink);
				if (oldPrice.compareTo(saved.getEffectivePrice()) > 0) {
					String email = favorite.getUser().getEmail();
					String name = favorite.getUser().getName();
					String productName = saved.getName();
					afterCommit(() -> emailService.sendFavoritePriceDropAsync(
							email, name, productName, productLink));
				}
			}
			boolean newSize = saved.getSizesAndStocks().entrySet().stream()
					.anyMatch(entry -> entry.getValue() != null && entry.getValue() > 0
							&& oldStocks.getOrDefault(entry.getKey(), 0) <= 0);
			if (newSize) {
				notificationService.createForUserInApp(favorite.getUser(), "STOCK_CHANGED",
						"Favori ürününe yeni stok geldi",
						saved.getName() + " için yeni beden stokları aktif.",
						productLink);
				String email = favorite.getUser().getEmail();
				String name = favorite.getUser().getName();
				String productName = saved.getName();
				afterCommit(() -> emailService.sendFavoriteRestockAsync(
						email, name, productName, productLink));
			}
			if (wasActive && !saved.isActive()) {
				notificationService.createForUser(favorite.getUser(), "PRODUCT_STATUS",
						"Favori ürünün durumu değişti",
						saved.getName() + " ürünü artık satışta değil.",
						productLink);
			} else if (!wasActive && saved.isActive()) {
				notificationService.createForUser(favorite.getUser(), "PRODUCT_STATUS",
						"Favori ürünün durumu değişti",
						saved.getName() + " ürünü tekrar satışta.",
						productLink);
			}
		}
		return saved;
	}

	public void delete(UUID id) {
		Product product = findById(id);
		for (com.devsy.bsco.model.Favorite favorite : favoriteRepository.findByProductId(id)) {
			notificationService.createForUser(favorite.getUser(), "PRODUCT_STATUS",
					"Favori ürünün durumu değişti",
					product.getName() + " ürünü artık satışta değil.",
					"/collection?productId=" + product.getId());
		}
		favoriteRepository.deleteByProductId(id);
		product.setActive(false);
	}

	public Product activate(UUID id) {
		Product product = productRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
		product.setActive(true);
		Product saved = productRepository.save(product);
		for (com.devsy.bsco.model.Favorite favorite : favoriteRepository.findByProductId(id)) {
			notificationService.createForUserInApp(favorite.getUser(), "PRODUCT_STATUS",
					"Favori ürünün durumu değişti",
					product.getName() + " ürünü tekrar satışta.",
					"/collection?productId=" + product.getId());
			if (saved.getSizesAndStocks().values().stream().anyMatch(stock -> stock != null && stock > 0)) {
				String email = favorite.getUser().getEmail();
				String name = favorite.getUser().getName();
				String productName = saved.getName();
				String productLink = "/collection?productId=" + saved.getId();
				afterCommit(() -> emailService.sendFavoriteRestockAsync(
						email, name, productName, productLink));
			}
		}
		return saved;
	}

	private Product apply(Product product, ProductRequest request) {
		if (request.images().stream().anyMatch(image -> !mediaStorageService.isStoredMediaUrl(image.trim()))) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Product images must be uploaded through the media upload endpoint.");
		}
		List<String> images = new ArrayList<>(new LinkedHashSet<>(request.images().stream()
				.map(String::trim)
				.filter(image -> !image.equalsIgnoreCase(PRODUCT_SIZE_GUIDE_IMAGE))
				.toList()));
		if (!mediaStorageService.isStoredMediaUrl(PRODUCT_SIZE_GUIDE_IMAGE)) {
			throw new IllegalStateException("Default product size guide image is missing from media storage.");
		}
		images.add(PRODUCT_SIZE_GUIDE_IMAGE);
		product.setName(request.name().trim());
		product.setDescription(request.description().trim());
		product.setPrice(request.price());
		if (request.discountPrice() != null && request.discountPrice().compareTo(request.price()) >= 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"İndirimli fiyat, normal fiyattan düşük olmalıdır.");
		}
		product.setDiscountPrice(request.discountPrice());
		product.setImages(images);
		product.setSizesAndStocks(request.sizesAndStocks());
		return product;
	}

	private void afterCommit(Runnable callback) {
		if (!TransactionSynchronizationManager.isSynchronizationActive()) {
			callback.run();
			return;
		}
		TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
			@Override
			public void afterCommit() {
				callback.run();
			}
		});
	}
}
