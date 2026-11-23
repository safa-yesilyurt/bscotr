package com.devsy.bsco.repository;

import com.devsy.bsco.model.Favorite;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FavoriteRepository extends JpaRepository<Favorite, UUID> {
	@EntityGraph(attributePaths = "product")
	List<Favorite> findByUserIdOrderByCreatedAtDesc(UUID userId);

	Optional<Favorite> findByUserIdAndProductId(UUID userId, UUID productId);
	@EntityGraph(attributePaths = "user")
	List<Favorite> findByProductId(UUID productId);
	void deleteByUserId(UUID userId);
	void deleteByProductId(UUID productId);
}
