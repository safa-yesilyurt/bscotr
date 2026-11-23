package com.devsy.bsco.controller;

import com.devsy.bsco.dto.MediaUploadResponse;
import com.devsy.bsco.service.MediaStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/media")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class MediaController {
	private final MediaStorageService mediaStorageService;

	@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public MediaUploadResponse upload(@RequestPart("file") MultipartFile file) {
		return new MediaUploadResponse(mediaStorageService.store(file));
	}
}
