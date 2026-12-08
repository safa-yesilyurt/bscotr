package com.devsy.bsco.service;

import com.devsy.bsco.dto.ProductRequest;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.repository.FavoriteRepository;
import com.devsy.bsco.repository.ProductRepository;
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
public class ProductService {
	private final ProductRepository productRepository;
	private final FavoriteRepository favoriteRepository;
	private final MediaStorageService mediaStorageService;
	private final NotificationService notificationService;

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
		java.math.BigDecimal oldPrice = product.getPrice();
		java.util.Map<String, Integer> oldStocks = new java.util.HashMap<>(product.getSizesAndStocks());
		boolean wasActive = product.isActive();
		Product saved = productRepository.save(apply(product, request));
		List<com.devsy.bsco.model.Favorite> favorites = favoriteRepository.findByProductId(id);
		String productLink = "/collection?productId=" + saved.getId();
		for (com.devsy.bsco.model.Favorite favorite : favorites) {
			if (oldPrice.compareTo(saved.getPrice()) != 0) {
				notificationService.createForUser(favorite.getUser(), "PRICE_CHANGED",
						"Favori ürünün fiyatı değişti",
						saved.getName() + " ürününün yeni fiyatı " + saved.getPrice() + " TL.",
						productLink);
			}
			boolean newSize = saved.getSizesAndStocks().entrySet().stream()
					.anyMatch(entry -> entry.getValue() != null && entry.getValue() > 0
							&& oldStocks.getOrDefault(entry.getKey(), 0) <= 0);
			if (newSize) {
				notificationService.createForUser(favorite.getUser(), "STOCK_CHANGED",
						"Favori ürününe yeni stok geldi",
						saved.getName() + " için yeni beden stokları aktif.",
						productLink);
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
			notificationService.createForUser(favorite.getUser(), "PRODUCT_STATUS",
					"Favori ürünün durumu değişti",
					product.getName() + " ürünü tekrar satışta.",
					"/collection?productId=" + product.getId());
		}
		return saved;
	}

	private Product apply(Product product, ProductRequest request) {
		if (request.images().stream().anyMatch(image -> !mediaStorageService.isStoredMediaUrl(image.trim()))) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Product images must be uploaded through the media upload endpoint.");
		}
		product.setName(request.name().trim());
		product.setDescription(request.description().trim());
		product.setPrice(request.price());
		product.setImages(request.images().stream().map(String::trim).toList());
		product.setSizesAndStocks(request.sizesAndStocks());
		return product;
	}
}
