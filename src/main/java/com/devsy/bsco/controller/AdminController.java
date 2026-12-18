package com.devsy.bsco.controller;

import com.devsy.bsco.dto.AdminDashboardResponse;
import com.devsy.bsco.dto.AdminOrderResponse;
import com.devsy.bsco.dto.AdminReviewResponse;
import com.devsy.bsco.dto.ContactMessageResponse;
import com.devsy.bsco.dto.DiscountCouponRequest;
import com.devsy.bsco.dto.DiscountCouponResponse;
import com.devsy.bsco.dto.CampaignSendResponse;
import com.devsy.bsco.dto.CampaignTemplateRequest;
import com.devsy.bsco.dto.CampaignTemplateResponse;
import com.devsy.bsco.dto.OrderStatusRequest;
import com.devsy.bsco.dto.ProductRating;
import com.devsy.bsco.dto.ProductResponse;
import com.devsy.bsco.dto.UserRequest;
import com.devsy.bsco.dto.UserResponse;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.service.AdminDashboardService;
import com.devsy.bsco.service.ContactMessageService;
import com.devsy.bsco.service.OrderService;
import com.devsy.bsco.service.ProductService;
import com.devsy.bsco.service.ReviewService;
import com.devsy.bsco.service.SiteContentService;
import com.devsy.bsco.service.UserService;
import com.devsy.bsco.service.DiscountCouponService;
import com.devsy.bsco.service.MarketingService;
import tools.jackson.databind.JsonNode;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminController {
	private final AdminDashboardService dashboardService;
	private final ProductService productService;
	private final ReviewService reviewService;
	private final OrderService orderService;
	private final UserService userService;
	private final ContactMessageService contactMessageService;
	private final SiteContentService siteContentService;
	private final DiscountCouponService discountCouponService;
	private final MarketingService marketingService;

	@GetMapping("/dashboard")
	public AdminDashboardResponse dashboard() {
		return dashboardService.getSummary();
	}

	@GetMapping("/products")
	public List<ProductResponse> products() {
		List<Product> products = productService.findAllForAdmin();
		Map<UUID, ProductRating> ratings = reviewService.ratingStats(
				products.stream().map(Product::getId).toList());
		return products.stream()
				.map(product -> ProductResponse.from(product,
						ratings.getOrDefault(product.getId(), ProductRating.empty())))
				.toList();
	}

	@PutMapping("/products/{id}/activate")
	public ProductResponse activateProduct(@PathVariable("id") UUID id) {
		Product product = productService.activate(id);
		return ProductResponse.from(product, reviewService.ratingStats(product.getId()));
	}

	@GetMapping("/orders")
	public List<AdminOrderResponse> orders(
			@RequestParam(name = "status", required = false) OrderStatus status) {
		return orderService.findAdminOrders(status);
	}

	@PatchMapping("/orders/{id}/status")
	public AdminOrderResponse updateOrderStatus(
			@PathVariable("id") UUID id,
			@Valid @RequestBody OrderStatusRequest request) {
		return orderService.updateStatusForAdmin(id, request);
	}

	@GetMapping("/comments")
	public List<AdminReviewResponse> comments() {
		return reviewService.findAllForAdmin();
	}

	@DeleteMapping("/comments/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteComment(@PathVariable("id") UUID id) {
		reviewService.delete(id);
	}

	@GetMapping("/messages")
	public List<ContactMessageResponse> messages() {
		return contactMessageService.findAll();
	}

	@PutMapping("/messages/{id}/read")
	public ContactMessageResponse setMessageRead(
			@PathVariable("id") UUID id,
			@RequestParam("read") boolean read) {
		return contactMessageService.setRead(id, read);
	}

	@DeleteMapping("/messages/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteMessage(@PathVariable("id") UUID id) {
		contactMessageService.delete(id);
	}

	@PatchMapping("/messages/{id}/reply")
	public ContactMessageResponse replyMessage(
			@PathVariable("id") UUID id,
			@RequestBody java.util.Map<String, String> body) {
		return contactMessageService.reply(id, body.get("reply"));
	}

	@PutMapping("/users/{id}")
	public UserResponse updateUser(@PathVariable("id") UUID id, @Valid @RequestBody UserRequest request) {
		return UserResponse.from(userService.update(id, request));
	}

	@PutMapping("/site-content")
	public JsonNode updateSiteContent(@RequestBody JsonNode content) {
		return siteContentService.update(content);
	}

	@PostMapping("/site-content/reset")
	public JsonNode resetSiteContent() {
		return siteContentService.reset();
	}

	@GetMapping("/coupons")
	public List<DiscountCouponResponse> coupons() {
		return discountCouponService.findAll();
	}

	@PostMapping("/coupons")
	public ResponseEntity<DiscountCouponResponse> createCoupon(
			@Valid @RequestBody DiscountCouponRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(discountCouponService.create(request));
	}

	@PutMapping("/coupons/{id}")
	public DiscountCouponResponse updateCoupon(
			@PathVariable("id") UUID id,
			@Valid @RequestBody DiscountCouponRequest request) {
		return discountCouponService.update(id, request);
	}

	@DeleteMapping("/coupons/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteCoupon(@PathVariable("id") UUID id) {
		discountCouponService.delete(id);
	}

	@GetMapping("/campaign")
	public CampaignTemplateResponse campaignTemplate() {
		return marketingService.getTemplate();
	}

	@PutMapping("/campaign")
	public CampaignTemplateResponse saveCampaignTemplate(
			@Valid @RequestBody CampaignTemplateRequest request) {
		return marketingService.saveTemplate(request);
	}

	@PostMapping("/campaign/send")
	public CampaignSendResponse sendCampaign() {
		return marketingService.sendCampaign();
	}
}
