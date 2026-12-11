package com.devsy.bsco.dto;

import com.devsy.bsco.model.CampaignTemplate;

public record CampaignTemplateResponse(
		String subject,
		String heading,
		String content,
		String buttonText,
		String buttonUrl) {

	public static CampaignTemplateResponse from(CampaignTemplate template) {
		return new CampaignTemplateResponse(
				template.getSubject(),
				template.getHeading(),
				template.getContent(),
				template.getButtonText(),
				template.getButtonUrl());
	}
}
