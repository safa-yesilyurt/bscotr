package com.devsy.bsco.repository;

import com.devsy.bsco.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.List;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {
	boolean existsByName(String name);
	@Query("select distinct p from Product p join p.images image where image = :imageUrl")
	Optional<Product> findByImageUrl(@Param("imageUrl") String imageUrl);
	List<Product> findAllByActiveTrue();
	List<Product> findAllByOrderByIdDesc();
	Optional<Product> findByIdAndActiveTrue(UUID id);
	long countByActiveTrue();

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select p from Product p where p.id = :id and p.active = true")
	Optional<Product> findByIdForUpdate(@Param("id") UUID id);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select p from Product p where p.id = :id")
	Optional<Product> findByIdForUpdateIncludingInactive(@Param("id") UUID id);
}
