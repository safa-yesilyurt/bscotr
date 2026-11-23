package com.devsy.bsco.validation;

import java.util.regex.Pattern;

public final class PhoneNumbers {
	private static final Pattern INTERNATIONAL = Pattern.compile("^\\+[1-9][0-9]{7,14}$");
	private static final int TURKISH_PHONE_LENGTH = 13;

	private PhoneNumbers() {
	}

	public static boolean isValid(String phoneNumber) {
		return phoneNumber != null
				&& INTERNATIONAL.matcher(phoneNumber).matches()
				&& (!phoneNumber.startsWith("+90") || phoneNumber.length() == TURKISH_PHONE_LENGTH);
	}
}
