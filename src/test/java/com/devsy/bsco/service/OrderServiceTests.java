package com.devsy.bsco.service;

import com.devsy.bsco.dto.OrderItemRequest;
import com.devsy.bsco.dto.OrderRequest;
import com.devsy.bsco.dto.OrderStatusRequest;
import com.devsy.bsco.model.CustomerOrder;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.model.PaymentMethod;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.UUID;
import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OrderServiceTests {
	private final CustomerOrderRepository orderRepository = mock(CustomerOrderRepository.class);
	private final ProductRepository productRepository = mock(ProductRepository.class);
	private final NotificationService notificationService = mock(NotificationService.class);
	private final OrderService service = new OrderService(orderRepository, productRepository, notificationService);

	@Test
	void requiresTrackingCodeBeforeMarkingAnOrderAsShipped() {
		UUID orderId = UUID.randomUUID();
		when(orderRepository.findWithDetailsById(orderId)).thenReturn(Optional.of(new CustomerOrder()));

		assertThatThrownBy(() -> service.updateStatus(orderId, new OrderStatusRequest(OrderStatus.SHIPPED, " ")))
				.isInstanceOf(ResponseStatusException.class)
				.hasMessageContaining("tracking code is required");

		verify(orderRepository, never()).save(org.mockito.ArgumentMatchers.any());
	}

	@Test
	void appliesFivePercentDiscountToBankTransferOrders() {
		UUID productId = UUID.randomUUID();
		Product product = new Product();
		product.setId(productId);
		product.setName("Evening dress");
		product.setPrice(new BigDecimal("1000.00"));
		product.setSizesAndStocks(new HashMap<>(Map.of("38", 2)));
		when(productRepository.findByIdForUpdate(productId)).thenReturn(Optional.of(product));
		when(orderRepository.save(any(CustomerOrder.class))).thenAnswer(invocation -> invocation.getArgument(0));

		var response = service.create(new User(), new OrderRequest(
				List.of(new OrderItemRequest(productId, "38", 1)), PaymentMethod.BANK_TRANSFER));

		assertThat(response.subtotalAmount()).isEqualByComparingTo("1000.00");
		assertThat(response.discountAmount()).isEqualByComparingTo("50.00");
		assertThat(response.deliveryFeeAmount()).isEqualByComparingTo("0.00");
		assertThat(response.totalAmount()).isEqualByComparingTo("950.00");
		assertThat(response.paymentMethod()).isEqualTo(PaymentMethod.BANK_TRANSFER);
		assertThat(response.status()).isEqualTo(OrderStatus.WAITING_PAYMENT);
	}

	@Test
	void doesNotDiscountCashOnDeliveryOrders() {
		UUID productId = UUID.randomUUID();
		Product product = new Product();
		product.setId(productId);
		product.setName("Evening dress");
		product.setPrice(new BigDecimal("1000.00"));
		product.setSizesAndStocks(new HashMap<>(Map.of("38", 2)));
		when(productRepository.findByIdForUpdate(productId)).thenReturn(Optional.of(product));
		when(orderRepository.save(any(CustomerOrder.class))).thenAnswer(invocation -> invocation.getArgument(0));

		var response = service.create(new User(), new OrderRequest(
				List.of(new OrderItemRequest(productId, "38", 1)), PaymentMethod.CASH_ON_DELIVERY));

		assertThat(response.discountAmount()).isEqualByComparingTo("0.00");
		assertThat(response.deliveryFeeAmount()).isEqualByComparingTo("99.00");
		assertThat(response.totalAmount()).isEqualByComparingTo("1099.00");
		assertThat(response.status()).isEqualTo(OrderStatus.NEW);
	}
}
