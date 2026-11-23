package com.devsy.bsco.validation;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;

class TurkishAddressValidatorTests {
	private final TurkishAddressValidator validator = new TurkishAddressValidator(new ObjectMapper());

	@Test
	void acceptsDistrictsThatBelongToTheSelectedCity() {
		assertThat(validator.isValid("Ankara", "Çankaya")).isTrue();
		assertThat(validator.isValid("İstanbul", "Kadıköy")).isTrue();
	}

	@Test
	void rejectsUnknownCitiesAndMismatchedDistricts() {
		assertThat(validator.isValid("Ankara", "Kadıköy")).isFalse();
		assertThat(validator.isValid("Unknown", "Çankaya")).isFalse();
	}
}
