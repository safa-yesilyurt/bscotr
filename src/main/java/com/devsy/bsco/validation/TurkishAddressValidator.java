package com.devsy.bsco.validation;

import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Component
@Slf4j
public class TurkishAddressValidator {
	private final Map<String, List<String>> districtsByCity;

	public TurkishAddressValidator(ObjectMapper objectMapper) {
		try (var input = new ClassPathResource("turkey-districts.json").getInputStream()) {
			JsonNode data = objectMapper.readTree(input);
			Map<String, List<String>> result = new HashMap<>();
			data.properties().forEach(entry -> {
				List<String> districts = new ArrayList<>();
				entry.getValue().forEach(district -> districts.add(district.asString()));
				result.put(normalize(entry.getKey()), districts);
			});
			if (result.size() != 81 || result.values().stream().mapToInt(List::size).sum() != 973) {
				throw new IllegalStateException("The Turkish province and district dataset is incomplete.");
			}
			districtsByCity = Map.copyOf(result);
		} catch (IOException exception) {
			log.error("Could not load the Turkish province and district dataset.", exception);
			throw new IllegalStateException("Could not load the Turkish province and district dataset.", exception);
		}
	}

	public boolean isValid(String city, String district) {
		if (city == null || district == null) return false;
		List<String> districts = districtsByCity.get(normalize(city));
		return districts != null && districts.stream().anyMatch(value -> normalize(value).equals(normalize(district)));
	}

	private String normalize(String value) {
		return value.trim().toLowerCase(Locale.forLanguageTag("tr-TR"));
	}
}
