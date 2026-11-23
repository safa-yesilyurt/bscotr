package com.devsy.bsco.repository;

import com.devsy.bsco.model.SiteContent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface SiteContentRepository extends JpaRepository<SiteContent, UUID> {
}
