package com.devsy.bsco.repository;

import com.devsy.bsco.model.Notification;
import com.devsy.bsco.model.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {
	List<Notification> findTop50ByUserIdOrAudienceRoleOrderByCreatedAtDesc(UUID userId, Role audienceRole);
	List<Notification> findByUserIdOrAudienceRoleOrderByCreatedAtDesc(UUID userId, Role audienceRole);
	List<Notification> findTop50ByUserIdOrderByCreatedAtDesc(UUID userId);
	List<Notification> findByUserIdOrderByCreatedAtDesc(UUID userId);
	List<Notification> findByAudienceRoleOrderByCreatedAtDesc(Role audienceRole);
	long countByUserIdAndReadFalse(UUID userId);
	long countByAudienceRoleAndReadFalse(Role audienceRole);
	Optional<Notification> findByIdAndUserId(UUID id, UUID userId);
	Optional<Notification> findByIdAndAudienceRole(UUID id, Role audienceRole);

	@Query("""
			select n from Notification n
			where n.user.id = :userId
				and n.audienceRole = com.devsy.bsco.model.Role.CUSTOMER
				and (n.read = false
					or (n.readAt is not null and n.readAt >= :cutoff)
					or (n.readAt is null and n.createdAt >= :cutoff))
			order by n.createdAt desc
			""")
	List<Notification> findVisibleCustomerNotifications(
			@Param("userId") UUID userId,
			@Param("cutoff") Instant cutoff,
			Pageable pageable);

	@Query("""
			select n from Notification n
			where n.audienceRole = :audienceRole
				and (n.read = false
					or (n.readAt is not null and n.readAt >= :cutoff)
					or (n.readAt is null and n.createdAt >= :cutoff))
			order by n.createdAt desc
			""")
	List<Notification> findVisibleAdminNotifications(
			@Param("audienceRole") Role audienceRole,
			@Param("cutoff") Instant cutoff);

	@Modifying
	@Query("""
			delete from Notification n
			where n.read = true
				and ((n.readAt is not null and n.readAt < :cutoff)
					or (n.readAt is null and n.createdAt < :cutoff))
			""")
	int deleteExpiredReadNotifications(@Param("cutoff") Instant cutoff);
}
