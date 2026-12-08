package com.devsy.bsco.service;

import com.devsy.bsco.dto.ReviewRequest;
import com.devsy.bsco.dto.ReviewResponse;
import com.devsy.bsco.dto.ProductRating;
import com.devsy.bsco.model.Review;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.ReviewRepository;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
@RequiredArgsConstructor
public class ReviewService {
	private final ReviewRepository reviewRepository;
	private final CustomerOrderRepository orderRepository;
	private final ProductRepository productRepository;
	private final NotificationService notificationService;

	@Transactional(readOnly = true)
	public List<ReviewResponse> findByProduct(UUID productId) {
		var product = productRepository.findByIdAndActiveTrue(productId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
		return reviewRepository.findByProductIdOrderByCreatedAtDesc(product.getId()).stream()
				.map(ReviewResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public Optional<ReviewResponse> findMine(User user, UUID productId) {
		var product = productRepository.findByIdAndActiveTrue(productId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
		return reviewRepository.findByUserIdAndProductId(user.getId(), product.getId())
				.map(ReviewResponse::from);
	}

	public ReviewResponse create(User user, UUID productId, ReviewRequest request) {
		var product = productRepository.findByIdAndActiveTrue(productId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
		UUID productPrimaryKey = product.getId();
		if (!orderRepository.existsByUserIdAndStatusAndItemsProductId(
				user.getId(), OrderStatus.COMPLETED, productPrimaryKey)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN,
					"Only customers with a completed order for this product can review it");
		}
		if (reviewRepository.existsByUserIdAndProductId(user.getId(), productPrimaryKey)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already reviewed this product");
		}

		Review review = new Review();
		review.setUser(user);
		review.setProduct(product);
		review.setRating(request.rating());
		review.setText(request.text().trim());
		Review saved = reviewRepository.save(review);
		notificationService.createForAdmin("NEW_REVIEW", "Yeni yorum geldi",
				product.getName() + " ürünü için yeni yorum yapıldı.",
				"/admin?tab=moderation&section=comments&reviewId=" + saved.getId());
		return ReviewResponse.from(saved);
	}

	public ReviewResponse update(User user, UUID productId, ReviewRequest request) {
		var product = productRepository.findByIdAndActiveTrue(productId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
		if (!orderRepository.existsByUserIdAndStatusAndItemsProductId(
				user.getId(), OrderStatus.COMPLETED, product.getId())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN,
					"Only customers with a completed order for this product can update their review");
		}
		Review review = reviewRepository.findByUserIdAndProductId(user.getId(), product.getId())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found"));
		review.setRating(request.rating());
		review.setText(request.text().trim());
		return ReviewResponse.from(reviewRepository.save(review));
	}

	@Transactional(readOnly = true)
	public List<com.devsy.bsco.dto.AdminReviewResponse> findAllForAdmin() {
		return reviewRepository.findAllByOrderByCreatedAtDesc().stream()
				.map(com.devsy.bsco.dto.AdminReviewResponse::from)
				.toList();
	}

	public void delete(UUID reviewId) {
		Review review = reviewRepository.findById(reviewId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found"));
		reviewRepository.delete(review);
	}

	@Transactional(readOnly = true)
	public Map<UUID, ProductRating> ratingStats(List<UUID> productIds) {
		if (productIds.isEmpty()) {
			return Map.of();
		}
		return reviewRepository.findRatingStatsByProductIds(productIds).stream()
				.collect(Collectors.toMap(
						ReviewRepository.ProductRatingProjection::getProductId,
						rating -> new ProductRating(rating.getAverageRating(), rating.getReviewCount())));
	}

	@Transactional(readOnly = true)
	public ProductRating ratingStats(UUID productId) {
		double average = reviewRepository.averageRatingByProductId(productId);
		long count = reviewRepository.countByProductId(productId);
		return new ProductRating(average, count);
	}
}
