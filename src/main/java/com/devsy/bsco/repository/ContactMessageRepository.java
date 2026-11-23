package com.devsy.bsco.repository;

import com.devsy.bsco.model.ContactMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, UUID> {
	List<ContactMessage> findAllByOrderByCreatedAtDesc();
	List<ContactMessage> findByUserIdOrderByCreatedAtDesc(UUID userId);
	long countByReadFalse();
}
