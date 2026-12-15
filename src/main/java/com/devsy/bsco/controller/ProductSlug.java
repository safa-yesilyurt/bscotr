package com.devsy.bsco.controller;

import com.devsy.bsco.model.Product;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

final class ProductSlug {
	private ProductSlug() {
	}

	static String fromName(String name) {
		String slug = Normalizer.normalize(name.toLowerCase(Locale.forLanguageTag("tr")), Normalizer.Form.NFD)
				.replace('ı', 'i')
				.replaceAll("\\p{M}+", "")
				.replaceAll("[^a-z0-9]+", "-")
				.replaceAll("^-|-$", "");
		return slug.isBlank() ? "urun" : slug;
	}

	static Map<String, Long> counts(List<Product> products) {
		return products.stream()
				.map(product -> fromName(product.getName()))
				.collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
	}

	static String forProduct(Product product, Map<String, Long> slugCounts) {
		String slug = fromName(product.getName());
		if (slugCounts.getOrDefault(slug, 0L) > 1) {
			slug += "-" + product.getId().toString().substring(0, 8);
		}
		return slug;
	}
}
