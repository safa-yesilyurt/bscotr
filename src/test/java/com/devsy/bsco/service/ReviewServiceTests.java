package com.devsy.bsco.service;

import com.devsy.bsco.dto.ReviewRequest;
import com.devsy.bsco.dto.ReviewResponse;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.model.Review;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.repository.ProductRepository;
import com.devsy.bsco.repository.ReviewRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verifyNoInteractions;

class ReviewServiceTests {
	private final ReviewRepository reviewRepository = mock(ReviewRepository.class);
	private final CustomerOrderRepository orderRepository = mock(CustomerOrderRepository.class);
	private final ProductRepository productRepository = mock(ProductRepository.class);
	private final NotificationService notificationService = mock(NotificationService.class);
	private final ReviewService service = new ReviewService(
			reviewRepository, orderRepository, productRepository, notificationService);

	@Test
	void rejectsReviewsUntilCustomerHasCompletedOrderForProduct() {
		Product product = new Product();
		UUID productId = UUID.randomUUID();
		product.setId(productId);
		User customer = new User();
		customer.setId(UUID.randomUUID());
		when(productRepository.findByIdAndActiveTrue(productId))
				.thenReturn(Optional.of(product));
		when(orderRepository.existsByUserIdAndStatusAndItemsProductId(
				customer.getId(), OrderStatus.COMPLETED, product.getId())).thenReturn(false);

		assertThatThrownBy(() -> service.create(customer, productId, new ReviewRequest(5, "Great")))
				.isInstanceOfSatisfying(ResponseStatusException.class, error ->
						assertThat(error.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));

		verify(orderRepository).existsByUserIdAndStatusAndItemsProductId(
				customer.getId(), OrderStatus.COMPLETED, product.getId());
		verify(reviewRepository, never()).save(any(Review.class));
	}

	@Test
	void allowsReviewWhenCustomerHasCompletedOrderForProduct() {
		Product product = new Product();
		UUID productId = UUID.randomUUID();
		product.setId(productId);
		product.setName("Evening dress");
		User customer = new User();
		customer.setId(UUID.randomUUID());
		customer.setName("Ada");
		customer.setSurname("Yilmaz");
		when(productRepository.findByIdAndActiveTrue(productId))
				.thenReturn(Optional.of(product));
		when(orderRepository.existsByUserIdAndStatusAndItemsProductId(
				customer.getId(), OrderStatus.COMPLETED, product.getId())).thenReturn(true);
		when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));

		ReviewResponse created = service.create(customer, productId, new ReviewRequest(5, "Great"));

		assertThat(created.text()).isEqualTo("Great");
		verify(orderRepository).existsByUserIdAndStatusAndItemsProductId(
				customer.getId(), OrderStatus.COMPLETED, product.getId());
		verify(reviewRepository).save(any(Review.class));
	}

	@Test
	void rejectsCreatingAnotherReviewForSameProduct() {
		Product product = new Product();
		UUID productId = UUID.randomUUID();
		product.setId(productId);
		User customer = new User();
		customer.setId(UUID.randomUUID());
		when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.of(product));
		when(orderRepository.existsByUserIdAndStatusAndItemsProductId(
				customer.getId(), OrderStatus.COMPLETED, productId)).thenReturn(true);
		when(reviewRepository.existsByUserIdAndProductId(customer.getId(), productId)).thenReturn(true);

		assertThatThrownBy(() -> service.create(customer, productId, new ReviewRequest(4, "Another")))
				.isInstanceOfSatisfying(ResponseStatusException.class, error ->
						assertThat(error.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));

		verify(reviewRepository, never()).save(any(Review.class));
	}

	@Test
	void updatesOnlyExistingReviewBelongingToCustomer() {
		Product product = new Product();
		UUID productId = UUID.randomUUID();
		product.setId(productId);
		User customer = new User();
		customer.setId(UUID.randomUUID());
		customer.setName("Ada");
		customer.setSurname("Yilmaz");
		Review review = new Review();
		review.setUser(customer);
		review.setProduct(product);
		review.setRating(2);
		review.setText("Old review");
		when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.of(product));
		when(orderRepository.existsByUserIdAndStatusAndItemsProductId(
				customer.getId(), OrderStatus.COMPLETED, productId)).thenReturn(true);
		when(reviewRepository.findByUserIdAndProductId(customer.getId(), productId))
				.thenReturn(Optional.of(review));
		when(reviewRepository.save(review)).thenReturn(review);

		ReviewResponse updated = service.update(customer, productId, new ReviewRequest(5, "  Updated review  "));

		assertThat(updated.rating()).isEqualTo(5);
		assertThat(updated.text()).isEqualTo("Updated review");
		verify(reviewRepository).save(review);
		verifyNoInteractions(notificationService);
	}

	@Test
	void doesNotCreateReviewWhenUpdateTargetIsMissing() {
		Product product = new Product();
		UUID productId = UUID.randomUUID();
		product.setId(productId);
		User customer = new User();
		customer.setId(UUID.randomUUID());
		when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.of(product));
		when(orderRepository.existsByUserIdAndStatusAndItemsProductId(
				customer.getId(), OrderStatus.COMPLETED, productId)).thenReturn(true);
		when(reviewRepository.findByUserIdAndProductId(customer.getId(), productId))
				.thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.update(customer, productId, new ReviewRequest(5, "Review")))
				.isInstanceOfSatisfying(ResponseStatusException.class, error ->
						assertThat(error.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));

		verify(reviewRepository, never()).save(any(Review.class));
	}
}
