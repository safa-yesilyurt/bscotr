package com.devsy.bsco.validation;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PhoneNumbersTests {
	@Test
	void acceptsTurkishAndInternationalNumbersInE164Format() {
		assertThat(PhoneNumbers.isValid("+905323691355")).isTrue();
		assertThat(PhoneNumbers.isValid("+442071838750")).isTrue();
	}

	@Test
	void rejectsMalformedOrIncompleteNumbers() {
		assertThat(PhoneNumbers.isValid("05323691355")).isFalse();
		assertThat(PhoneNumbers.isValid("+9053236913")).isFalse();
		assertThat(PhoneNumbers.isValid("+90532369135599")).isFalse();
	}
}
