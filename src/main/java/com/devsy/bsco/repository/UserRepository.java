package com.devsy.bsco.repository;

import com.devsy.bsco.model.User;
import com.devsy.bsco.model.Role;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.List;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
	boolean existsByEmail(String email);
	java.util.Optional<User> findByEmail(String email);
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select user from User user where user.email = :email")
	Optional<User> findByEmailForUpdate(@Param("email") String email);
	java.util.Optional<User> findByRole(Role role);
	boolean existsByRole(Role role);
	long countByRole(Role role);
	List<User> findByRoleAndMarketingEmailsAllowedTrue(Role role);
	Optional<User> findByMarketingUnsubscribeToken(String marketingUnsubscribeToken);
}
