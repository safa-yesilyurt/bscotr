package com.devsy.bsco.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "campaign_templates")
@Getter
@Setter
@NoArgsConstructor
public class CampaignTemplate {
	@Id
	private Long id = 1L;

	@Column(nullable = false, length = 150)
	private String subject;

	@Column(nullable = false, length = 150)
	private String heading;

	@Column(nullable = false, length = 10000)
	private String content;

	@Column(length = 60)
	private String buttonText;

	@Column(length = 1000)
	private String buttonUrl;
}
