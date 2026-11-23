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
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class OrderService {
	private static final BigDecimal MAX_ORDER_TOTAL = new BigDecimal("9999999999.99");
	private static final BigDecimal CASH_ON_DELIVERY_FEE = new BigDecimal("99.00");

	private final CustomerOrderRepository orderRepository;
	private final ProductRepository productRepository;
	private final NotificationService notificationService;

	public OrderResponse create(User customer, OrderRequest request) {
		CustomerOrder order = new CustomerOrder();
		order.setUser(customer);
		order.setPaymentMethod(request.paymentMethod());
		order.setStatus(request.paymentMethod() == PaymentMethod.BANK_TRANSFER
				? OrderStatus.WAITING_PAYMENT
				: OrderStatus.NEW);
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

		BigDecimal discount = request.paymentMethod() == PaymentMethod.BANK_TRANSFER
				? total.multiply(new BigDecimal("0.05")).setScale(2, RoundingMode.HALF_UP)
				: BigDecimal.ZERO.setScale(2);
		BigDecimal deliveryFee = request.paymentMethod() == PaymentMethod.CASH_ON_DELIVERY
				? CASH_ON_DELIVERY_FEE
				: BigDecimal.ZERO.setScale(2);
		order.setSubtotalAmount(total);
		order.setDiscountAmount(discount);
		order.setDeliveryFeeAmount(deliveryFee);
		order.setTotalAmount(total.subtract(discount).add(deliveryFee));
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

	private CustomerOrder updateStatusInternal(UUID orderId, OrderStatusRequest request) {
		CustomerOrder order = findOrder(orderId);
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
		notificationService.createForUser(saved.getUser(), "ORDER_STATUS",
				"Siparişiniz güncellendi",
				"Sipariş durumu: " + saved.getStatus().name() + "." + trackingText,
				"/hesabim?tab=orders&orderId=" + saved.getId());
		return saved;
	}

	private CustomerOrder findOrder(UUID id) {
		return orderRepository.findWithDetailsById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
	}
}
