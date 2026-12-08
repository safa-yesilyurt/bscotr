package com.devsy.bsco.service;

import com.devsy.bsco.dto.OrderItemRequest;
import com.devsy.bsco.dto.OrderRequest;
import com.devsy.bsco.dto.OrderResponse;
import com.devsy.bsco.dto.OrderStatusRequest;
import com.devsy.bsco.model.CustomerOrder;
import com.devsy.bsco.model.OrderItem;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.model.PaymentMethod;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.model.Role;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.repository.ProductRepository;
import com.devsy.bsco.validation.TurkishAddressValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class OrderService {
	private static final BigDecimal MAX_ORDER_TOTAL = new BigDecimal("9999999999.99");
	private static final Duration BANK_TRANSFER_PAYMENT_WINDOW = Duration.ofHours(1);

	private final CustomerOrderRepository orderRepository;
	private final ProductRepository productRepository;
	private final NotificationService notificationService;
	private final TurkishAddressValidator addressValidator;

	public OrderResponse create(User customer, OrderRequest request) {
		if (request.paymentMethod() != PaymentMethod.BANK_TRANSFER) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Selected payment method is not currently supported.");
		}

		if (customer.getAddress() == null || customer.getAddress().isBlank()
				|| customer.getCity() == null || customer.getCity().isBlank()
				|| customer.getDistrict() == null || customer.getDistrict().isBlank()
				|| customer.getPostalCode() == null || !customer.getPostalCode().matches("\\d{5}")
				|| !addressValidator.isValid(customer.getCity(), customer.getDistrict())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Complete your delivery address before placing an order.");
		}

		CustomerOrder order = new CustomerOrder();
		order.setUser(customer);
		order.setPaymentMethod(request.paymentMethod());
		order.setStatus(OrderStatus.WAITING_PAYMENT);
		BigDecimal total = BigDecimal.ZERO;

		for (OrderItemRequest requestItem : request.items()) {
			Product product = productRepository.findByIdForUpdate(requestItem.productId())
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
							"Product not found"));
			String size = requestItem.size().trim();
			Integer stock = product.getSizesAndStocks().get(size);
			if (stock == null) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Product does not have size " + size + ": " + product.getName());
			}
			if (stock < requestItem.quantity()) {
				throw new ResponseStatusException(HttpStatus.CONFLICT,
						"Insufficient stock for " + product.getName() + " size " + size);
			}

			product.getSizesAndStocks().put(size, stock - requestItem.quantity());
			OrderItem item = new OrderItem();
			item.setProduct(product);
			item.setProductName(product.getName());
			item.setSize(size);
			item.setQuantity(requestItem.quantity());
			item.setUnitPrice(product.getPrice());
			order.addItem(item);
			total = total.add(product.getPrice().multiply(BigDecimal.valueOf(requestItem.quantity())));
			if (total.compareTo(MAX_ORDER_TOTAL) > 0) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order total exceeds the supported limit");
			}
		}

		BigDecimal discount = total.multiply(new BigDecimal("0.05")).setScale(2, RoundingMode.HALF_UP);
		order.setSubtotalAmount(total);
		order.setDiscountAmount(discount);
		order.setTotalAmount(total.subtract(discount));
		CustomerOrder saved = orderRepository.save(order);
		notificationService.createForAdmin("NEW_ORDER", "Yeni sipariş geldi",
				"Yeni sipariş oluşturuldu.", "/admin?tab=orders&orderId=" + saved.getId());
		return OrderResponse.from(saved);
	}

	@Transactional(readOnly = true)
	public List<OrderResponse> findOrders(User user, OrderStatus status) {
		List<CustomerOrder> orders;
		if (user.getRole() == Role.ADMIN) {
			orders = status == null
					? orderRepository.findAllByOrderByCreatedAtDesc()
					: orderRepository.findByStatusOrderByCreatedAtDesc(status);
		} else {
			orders = status == null
					? orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
					: orderRepository.findByUserIdAndStatusOrderByCreatedAtDesc(user.getId(), status);
		}
		return orders.stream().map(OrderResponse::from).toList();
	}

	@Transactional(readOnly = true)
	public List<com.devsy.bsco.dto.AdminOrderResponse> findAdminOrders(OrderStatus status) {
		List<CustomerOrder> orders = status == null
				? orderRepository.findAllByOrderByCreatedAtDesc()
				: orderRepository.findByStatusOrderByCreatedAtDesc(status);
		return orders.stream().map(com.devsy.bsco.dto.AdminOrderResponse::from).toList();
	}

	@Transactional(readOnly = true)
	public OrderResponse findById(User user, UUID orderId) {
		CustomerOrder order = findOrder(orderId);
		if (user.getRole() != Role.ADMIN && !order.getUser().getId().equals(user.getId())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot access this order");
		}
		return OrderResponse.from(order);
	}

	public OrderResponse updateStatus(UUID orderId, OrderStatusRequest request) {
		return OrderResponse.from(updateStatusInternal(orderId, request));
	}

	public com.devsy.bsco.dto.AdminOrderResponse updateStatusForAdmin(
			UUID orderId,
			OrderStatusRequest request) {
		return com.devsy.bsco.dto.AdminOrderResponse.from(updateStatusInternal(orderId, request));
	}

	@Scheduled(fixedDelay = 60_000L)
	public void cancelExpiredBankTransferOrders() {
		Instant cutoff = Instant.now().minus(BANK_TRANSFER_PAYMENT_WINDOW);
		List<UUID> expiredOrderIds = orderRepository.findExpiredBankTransferOrderIds(
				OrderStatus.WAITING_PAYMENT, PaymentMethod.BANK_TRANSFER, cutoff);

		for (UUID orderId : expiredOrderIds) {
			CustomerOrder order = orderRepository.findWithDetailsByIdForUpdate(orderId).orElse(null);
			if (order == null || order.getCreatedAt().isAfter(cutoff)) {
				continue;
			}
			if (order.getStatus() != OrderStatus.WAITING_PAYMENT
					|| order.getPaymentMethod() != PaymentMethod.BANK_TRANSFER) {
				continue;
			}
			for (OrderItem item : order.getItems()) {
				Product product = productRepository.findByIdForUpdateIncludingInactive(item.getProduct().getId())
						.orElseThrow(() -> new IllegalStateException(
								"Cannot restore stock for missing product " + item.getProduct().getId()));
				String size = item.getSize();
				Integer stock = product.getSizesAndStocks().get(size);
				if (stock == null) {
					throw new IllegalStateException(
							"Cannot restore stock for missing size " + size + " on product " + product.getId());
				}
				product.getSizesAndStocks().put(size, Math.addExact(stock, item.getQuantity()));
				productRepository.save(product);
			}
			order.setStatus(OrderStatus.CANCELLED);
			orderRepository.save(order);
			notificationService.createForUser(order.getUser(), "ORDER_STATUS",
					"Siparişiniz iptal edildi",
					"Ödeme 1 saat içinde tamamlanmadığı için siparişiniz iptal edildi. Ürünler yeniden stoğa eklendi.",
					"/hesabim?tab=orders&orderId=" + order.getId());
		}
	}

	private CustomerOrder updateStatusInternal(UUID orderId, OrderStatusRequest request) {
		CustomerOrder order = orderRepository.findWithDetailsByIdForUpdate(orderId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
		if (order.getStatus() == OrderStatus.CANCELLED || request.status() == OrderStatus.CANCELLED) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Cancelled orders cannot be changed.");
		}
		OrderStatus previousStatus = order.getStatus();
		if (request.status() == OrderStatus.SHIPPED
				&& (request.trackingCode() == null || request.trackingCode().isBlank())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"A tracking code is required when an order is marked as shipped.");
		}
		order.setStatus(request.status());
		if (request.trackingCode() != null) {
			String trackingCode = request.trackingCode().trim();
			order.setTrackingCode(trackingCode.isEmpty() ? null : trackingCode);
		}
		CustomerOrder saved = orderRepository.save(order);
		String trackingText = saved.getTrackingCode() == null ? "" : " Kargo kodu: " + saved.getTrackingCode();
		boolean justCompleted = previousStatus != OrderStatus.COMPLETED
				&& saved.getStatus() == OrderStatus.COMPLETED;
		notificationService.createForUser(saved.getUser(), "ORDER_STATUS",
				justCompleted ? "Siparişiniz tamamlandı" : "Siparişiniz güncellendi",
				justCompleted
						? "Siparişiniz tamamlandı. Deneyiminizi paylaşmak için ürünlerinize değerlendirme bırakabilirsiniz."
						: "Sipariş durumu: " + saved.getStatus().name() + "." + trackingText,
				"/hesabim?tab=orders&orderId=" + saved.getId());
		return saved;
	}

	private CustomerOrder findOrder(UUID id) {
		return orderRepository.findWithDetailsById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
	}
}
