package com.devsy.bsco.repository;

import com.devsy.bsco.model.CustomerOrder;
import com.devsy.bsco.model.OrderStatus;
import com.devsy.bsco.model.PaymentMethod;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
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

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select o from CustomerOrder o where o.id = :id")
	java.util.Optional<CustomerOrder> findWithDetailsByIdForUpdate(@Param("id") UUID id);

	@Query("""
			select o.id from CustomerOrder o
			where o.status = :status
			and o.paymentMethod = :paymentMethod
			and o.createdAt <= :cutoff
			""")
	List<UUID> findExpiredBankTransferOrderIds(
			@Param("status") OrderStatus status,
			@Param("paymentMethod") PaymentMethod paymentMethod,
			@Param("cutoff") Instant cutoff);

	boolean existsByUserIdAndStatusAndItemsProductId(UUID userId, OrderStatus status, UUID productId);
	void deleteByUserId(UUID userId);
	boolean existsByItemsProductId(UUID productId);
	@Query("select coalesce(sum(o.totalAmount), 0) from CustomerOrder o")
	java.math.BigDecimal sumTotalAmount();
}
