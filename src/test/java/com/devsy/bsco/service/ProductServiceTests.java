package com.devsy.bsco.service;

import com.devsy.bsco.dto.ProductRequest;
import com.devsy.bsco.model.Product;
import com.devsy.bsco.repository.FavoriteRepository;
import com.devsy.bsco.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ProductServiceTests {
	@TempDir
	Path uploadDirectory;

	@Test
	void appendsTheSizeGuideToNewProductsAndRemovesDuplicateImages() throws Exception {
		String firstFilename = UUID.randomUUID() + ".jpg";
		String secondFilename = UUID.randomUUID() + ".jpg";
		String firstImage = "/media/" + firstFilename;
		String secondImage = "/media/" + secondFilename;
		Files.write(uploadDirectory.resolve(firstFilename), new byte[] { 1 });
		Files.write(uploadDirectory.resolve(secondFilename), new byte[] { 1 });
		Files.write(uploadDirectory.resolve(
				ProductService.PRODUCT_SIZE_GUIDE_IMAGE.substring("/media/".length())), new byte[] { 1 });

		ProductRepository productRepository = mock(ProductRepository.class);
		when(productRepository.save(org.mockito.ArgumentMatchers.any(Product.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));
		ProductService service = new ProductService(
				productRepository,
				mock(FavoriteRepository.class),
				new MediaStorageService(uploadDirectory.toString()),
				mock(NotificationService.class),
				mock(EmailService.class));

		Product product = service.create(new ProductRequest(
				"Test dress",
				"Description",
				new BigDecimal("100.00"),
				null,
				List.of(firstImage, firstImage, secondImage, ProductService.PRODUCT_SIZE_GUIDE_IMAGE),
				Map.of("36", 1)));

		assertThat(product.getImages()).containsExactly(
				firstImage,
				secondImage,
				ProductService.PRODUCT_SIZE_GUIDE_IMAGE);
	}
}
