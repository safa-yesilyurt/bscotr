package com.devsy.bsco.repository;

import com.devsy.bsco.model.Review;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, UUID> {
	@EntityGraph(attributePaths = {"user", "product"})
	List<Review> findByProductIdOrderByCreatedAtDesc(UUID productId);
	@EntityGraph(attributePaths = {"user", "product"})
	List<Review> findAllByOrderByCreatedAtDesc();

	@EntityGraph(attributePaths = {"user", "product"})
	Optional<Review> findByUserIdAndProductId(UUID userId, UUID productId);
	boolean existsByUserIdAndProductId(UUID userId, UUID productId);
	boolean existsByProductId(UUID productId);
	void deleteByUserId(UUID userId);

	@Query("select coalesce(avg(r.rating), 0) from Review r where r.product.id = :productId")
	double averageRatingByProductId(@Param("productId") UUID productId);

	long countByProductId(UUID productId);

	@Query("""
			select r.product.id as productId, avg(r.rating) as averageRating, count(r.id) as reviewCount
			from Review r
			where r.product.id in :productIds
			group by r.product.id
			""")
	List<ProductRatingProjection> findRatingStatsByProductIds(@Param("productIds") Collection<UUID> productIds);

	interface ProductRatingProjection {
		UUID getProductId();
		Double getAverageRating();
		Long getReviewCount();
	}
}
