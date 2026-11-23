package com.devsy.bsco.service;

import com.devsy.bsco.dto.ProductResponse;
import com.devsy.bsco.dto.ProductRating;
import com.devsy.bsco.model.Favorite;
import com.devsy.bsco.model.User;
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
public class FavoriteService {
	private final FavoriteRepository favoriteRepository;
	private final ProductRepository productRepository;
	private final ReviewService reviewService;

	public boolean toggle(User user, UUID productId) {
		var product = productRepository.findById(productId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
		var existing = favoriteRepository.findByUserIdAndProductId(user.getId(), product.getId());
		if (existing.isPresent()) {
			favoriteRepository.delete(existing.get());
			return false;
		}

		product = productRepository.findByIdAndActiveTrue(productId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
		Favorite favorite = new Favorite();
		favorite.setUser(user);
		favorite.setProduct(product);
		favoriteRepository.save(favorite);
		return true;
	}

	@Transactional(readOnly = true)
	public List<ProductResponse> findAll(User user) {
		var products = favoriteRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
				.map(Favorite::getProduct)
				.toList();
		var ratings = reviewService.ratingStats(products.stream().map(product -> product.getId()).toList());
		return products.stream()
				.map(product -> ProductResponse.from(product,
						ratings.getOrDefault(product.getId(), ProductRating.empty())))
				.toList();
	}
}
