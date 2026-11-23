package com.devsy.bsco.repository;

import com.devsy.bsco.model.CustomerOrder;
import com.devsy.bsco.model.OrderStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, UUID> {
	@EntityGraph(attributePaths = {"items", "items.product", "user"})
	List<CustomerOrder> findByUserIdOrderByCreatedAtDesc(UUID userId);

	@EntityGraph(attributePaths = {"items", "items.product", "user"})
	List<CustomerOrder> findAllByOrderByCreatedAtDesc();

	@EntityGraph(attributePaths = {"items", "items.product", "user"})
	List<CustomerOrder> findByStatusOrderByCreatedAtDesc(OrderStatus status);

	@EntityGraph(attributePaths = {"items", "items.product", "user"})
	List<CustomerOrder> findByUserIdAndStatusOrderByCreatedAtDesc(UUID userId, OrderStatus status);

	@EntityGraph(attributePaths = {"items", "items.product", "user"})
	java.util.Optional<CustomerOrder> findWithDetailsById(UUID id);

	boolean existsByUserIdAndStatusAndItemsProductId(UUID userId, OrderStatus status, UUID productId);
	void deleteByUserId(UUID userId);
	boolean existsByItemsProductId(UUID productId);
	@Query("select coalesce(sum(o.totalAmount), 0) from CustomerOrder o")
	java.math.BigDecimal sumTotalAmount();
}
