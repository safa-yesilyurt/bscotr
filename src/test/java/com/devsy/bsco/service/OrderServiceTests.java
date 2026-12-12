package com.devsy.bsco.service;

import com.devsy.bsco.dto.OrderItemRequest;
import com.devsy.bsco.dto.OrderRequest;
import com.devsy.bsco.dto.OrderStatusRequest;
import com.devsy.bsco.model.CustomerOrder;
import com.devsy.bsco.model.OrderItem;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.model.PaymentMethod;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.repository.ProductRepository;
import com.devsy.bsco.validation.TurkishAddressValidator;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.UUID;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.contains;

class OrderServiceTests {
	private final CustomerOrderRepository orderRepository = mock(CustomerOrderRepository.class);
	private final ProductRepository productRepository = mock(ProductRepository.class);
	private final NotificationService notificationService = mock(NotificationService.class);
	private final TurkishAddressValidator addressValidator = mock(TurkishAddressValidator.class);
	private final OrderService service = new OrderService(
			orderRepository, productRepository, notificationService, addressValidator);

	@Test
	void requiresTrackingCodeBeforeMarkingAnOrderAsShipped() {
		UUID orderId = UUID.randomUUID();
		when(orderRepository.findWithDetailsByIdForUpdate(orderId)).thenReturn(Optional.of(new CustomerOrder()));

		assertThatThrownBy(() -> service.updateStatus(orderId, new OrderStatusRequest(OrderStatus.SHIPPED, " ")))
				.isInstanceOf(ResponseStatusException.class)
				.hasMessageContaining("tracking code is required");

		verify(orderRepository, never()).save(org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifiesCustomerToLeaveReviewsWhenOrderIsCompleted() {
		UUID orderId = UUID.randomUUID();
		User customer = new User();
		CustomerOrder order = new CustomerOrder();
		order.setId(orderId);
		order.setUser(customer);
		order.setStatus(OrderStatus.SHIPPED);
		when(orderRepository.findWithDetailsByIdForUpdate(orderId)).thenReturn(Optional.of(order));
		when(orderRepository.save(any(CustomerOrder.class))).thenAnswer(invocation -> invocation.getArgument(0));

		service.updateStatus(orderId, new OrderStatusRequest(OrderStatus.COMPLETED, null));

		verify(notificationService).createForUser(
				eq(customer),
				eq("ORDER_STATUS"),
				eq("Siparişiniz tamamlandı"),
				contains("değerlendirme"),
				eq("/hesabim?tab=orders&orderId=" + orderId));
	}

	@Test
	void appliesFivePercentDiscountToBankTransferOrders() {
		UUID productId = UUID.randomUUID();
		Product product = new Product();
		product.setId(productId);
		product.setName("Evening dress");
		product.setPrice(new BigDecimal("1000.00"));
		product.setSizesAndStocks(new HashMap<>(Map.of("38", 2)));
		when(addressValidator.isValid("İstanbul", "Kadıköy")).thenReturn(true);
		when(productRepository.findByIdForUpdate(productId)).thenReturn(Optional.of(product));
		when(orderRepository.save(any(CustomerOrder.class))).thenAnswer(invocation -> invocation.getArgument(0));

		var response = service.create(completeCustomer(), new OrderRequest(
				List.of(new OrderItemRequest(productId, "38", 1)), PaymentMethod.BANK_TRANSFER));

		assertThat(response.subtotalAmount()).isEqualByComparingTo("1000.00");
		assertThat(response.discountAmount()).isEqualByComparingTo("50.00");
		assertThat(response.totalAmount()).isEqualByComparingTo("950.00");
		assertThat(response.paymentMethod()).isEqualTo(PaymentMethod.BANK_TRANSFER);
		assertThat(response.status()).isEqualTo(OrderStatus.WAITING_PAYMENT);
	}

	@Test
	void createsGuestBankTransferOrderWithoutAUser() {
		UUID productId = UUID.randomUUID();
		Product product = new Product();
		product.setId(productId);
		product.setName("Guest evening dress");
		product.setPrice(new BigDecimal("1000.00"));
		product.setSizesAndStocks(new HashMap<>(Map.of("38", 2)));
		when(addressValidator.isValid("İstanbul", "Kadıköy")).thenReturn(true);
		when(productRepository.findByIdForUpdate(productId)).thenReturn(Optional.of(product));
		when(orderRepository.save(any(CustomerOrder.class))).thenAnswer(invocation -> invocation.getArgument(0));

		var guest = new OrderRequest.GuestOrderDetails(
				"Ayse", "Yilmaz", "guest@example.com", "5551234567",
				"Test adresi", "İstanbul", "Kadıköy", "34710");
		var response = service.create(null, new OrderRequest(
				List.of(new OrderItemRequest(productId, "38", 1)),
				PaymentMethod.BANK_TRANSFER,
				null,
				guest));

		assertThat(response.paymentMethod()).isEqualTo(PaymentMethod.BANK_TRANSFER);
		assertThat(response.status()).isEqualTo(OrderStatus.WAITING_PAYMENT);
		assertThat(response.totalAmount()).isEqualByComparingTo("950.00");
		verify(orderRepository).save(any(CustomerOrder.class));
	}

	@Test
	void chargesDiscountedProductPriceAndKeepsNormalPriceAsReference() {
		UUID productId = UUID.randomUUID();
		Product product = new Product();
		product.setId(productId);
		product.setName("Evening dress");
		product.setPrice(new BigDecimal("1000.00"));
		product.setDiscountPrice(new BigDecimal("800.00"));
		product.setSizesAndStocks(new HashMap<>(Map.of("38", 2)));
		when(addressValidator.isValid("İstanbul", "Kadıköy")).thenReturn(true);
		when(productRepository.findByIdForUpdate(productId)).thenReturn(Optional.of(product));
		when(orderRepository.save(any(CustomerOrder.class))).thenAnswer(invocation -> invocation.getArgument(0));

		var response = service.create(completeCustomer(), new OrderRequest(
				List.of(new OrderItemRequest(productId, "38", 1)), PaymentMethod.BANK_TRANSFER));

		assertThat(response.subtotalAmount()).isEqualByComparingTo("800.00");
		assertThat(response.discountAmount()).isEqualByComparingTo("40.00");
		assertThat(response.totalAmount()).isEqualByComparingTo("760.00");
	}

	@Test
	void rejectsLegacyUnsupportedPaymentMethod() {
		var request = new OrderRequest(
				List.of(new OrderItemRequest(UUID.randomUUID(), "38", 1)), PaymentMethod.CASH_ON_DELIVERY);

		assertThatThrownBy(() -> service.create(completeCustomer(), request))
				.isInstanceOf(ResponseStatusException.class)
				.hasMessageContaining("Selected payment method is not currently supported");

		verifyNoInteractions(productRepository, orderRepository);
	}

	@Test
	void cancelsExpiredBankTransferOrdersAndRestoresStock() {
		UUID orderId = UUID.randomUUID();
		UUID productId = UUID.randomUUID();
		User customer = new User();
		Product product = new Product();
		product.setId(productId);
		product.setSizesAndStocks(new HashMap<>(Map.of("38", 2)));
		OrderItem item = new OrderItem();
		item.setProduct(product);
		item.setSize("38");
		item.setQuantity(2);
		CustomerOrder order = new CustomerOrder();
		order.setId(orderId);
		order.setUser(customer);
		order.setPaymentMethod(PaymentMethod.BANK_TRANSFER);
		order.setStatus(OrderStatus.WAITING_PAYMENT);
		order.addItem(item);

		when(orderRepository.findExpiredBankTransferOrderIds(
				eq(OrderStatus.WAITING_PAYMENT), eq(PaymentMethod.BANK_TRANSFER), any()))
				.thenReturn(List.of(orderId));
		order.setCreatedAt(Instant.now().minus(Duration.ofHours(2)));
		when(orderRepository.findWithDetailsByIdForUpdate(orderId)).thenReturn(Optional.of(order));
		when(productRepository.findByIdForUpdateIncludingInactive(productId)).thenReturn(Optional.of(product));
		when(productRepository.save(product)).thenReturn(product);
		when(orderRepository.save(order)).thenReturn(order);

		service.cancelExpiredBankTransferOrders();

		assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELLED);
		assertThat(product.getSizesAndStocks()).containsEntry("38", 4);
		verify(notificationService).createForUser(
				eq(customer),
				eq("ORDER_STATUS"),
				eq("Siparişiniz iptal edildi"),
				contains("1 saat"),
				eq("/hesabim?tab=orders&orderId=" + orderId));
	}

	@Test
	void rejectsOrdersWhenDeliveryAddressIsIncomplete() {
		var request = new OrderRequest(
				List.of(new OrderItemRequest(UUID.randomUUID(), "38", 1)), PaymentMethod.BANK_TRANSFER);

		assertThatThrownBy(() -> service.create(new User(), request))
				.isInstanceOf(ResponseStatusException.class)
				.hasMessageContaining("Complete your delivery address");

		verifyNoInteractions(productRepository, orderRepository);
	}

	private User completeCustomer() {
		User customer = new User();
		customer.setAddress("Caferağa Mahallesi, Moda Caddesi No: 1");
		customer.setCity("İstanbul");
		customer.setDistrict("Kadıköy");
		customer.setPostalCode("34710");
		return customer;
	}
}
