package com.devsy.bsco.service;

import com.devsy.bsco.dto.UserRequest;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.ReviewRepository;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.repository.FavoriteRepository;
import com.devsy.bsco.repository.UserRepository;
import com.devsy.bsco.validation.TurkishCities;
import com.devsy.bsco.validation.PhoneNumbers;
import com.devsy.bsco.validation.TurkishAddressValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.time.Instant;

@Service
@Transactional
@RequiredArgsConstructor
public class UserService {
	private final UserRepository userRepository;
	private final CustomerOrderRepository orderRepository;
	private final ReviewRepository reviewRepository;
	private final FavoriteRepository favoriteRepository;
	private final TurkishAddressValidator addressValidator;
	private final PasswordEncoder passwordEncoder;

	@Transactional(readOnly = true)
	public List<User> findAll() {
		return userRepository.findAll();
	}

	@Transactional(readOnly = true)
	public User findById(UUID id) {
		return userRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
	}

	@Transactional(readOnly = true)
	public User findByEmail(String email) {
		return userRepository.findByEmail(normalizeEmail(email))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
	}

	public User update(UUID id, UserRequest request) {
		User user = findById(id);
		if (request.name() != null) user.setName(requireValue(request.name(), "Name"));
		if (request.surname() != null) user.setSurname(requireValue(request.surname(), "Surname"));
		if (request.telephoneNumber() != null) {
			if (!PhoneNumbers.isValid(request.telephoneNumber())) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Phone number must include a valid international country code.");
			}
			user.setTelephoneNumber(request.telephoneNumber());
		}
		if (request.address() != null) user.setAddress(requireValue(request.address(), "Address"));
		if (request.city() != null) {
			String city = TurkishCities.normalize(request.city());
			if (city == null) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a valid Turkish city.");
			}
			user.setCity(city);
		}
		if (request.district() != null) user.setDistrict(requireValue(request.district(), "District"));
		if (request.postalCode() != null) user.setPostalCode(requireValue(request.postalCode(), "Postal code"));
		if (request.newPassword() != null) {
			if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Yeni şifre mevcut şifrenizden farklı olmalıdır.");
			}
			user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
		}
		if ((request.city() != null || request.district() != null)
				&& !addressValidator.isValid(user.getCity(), user.getDistrict())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Select a valid district for the chosen city.");
		}
		userRepository.save(user);
		return user;
	}

	public User updateMarketingPreference(UUID id, boolean allowed) {
		User user = findById(id);
		user.setMarketingEmailsAllowed(allowed);
		if (allowed) {
			if (user.getMarketingUnsubscribeToken() == null) {
				user.setMarketingUnsubscribeToken(UUID.randomUUID().toString());
			}
			user.setMarketingConsentAt(Instant.now());
		} else {
			user.setMarketingUnsubscribeToken(null);
			user.setMarketingConsentAt(null);
		}
		return userRepository.save(user);
	}

	public void delete(UUID id) {
		User user = findById(id);
		if (user.getRole() == com.devsy.bsco.model.Role.ADMIN) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The admin account cannot be deleted");
		}
		orderRepository.deleteByUserId(id);
		reviewRepository.deleteByUserId(id);
		favoriteRepository.deleteByUserId(id);
		userRepository.delete(user);
	}

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	private String requireValue(String value, String field) {
		String trimmed = value.trim();
		if (trimmed.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, field + " cannot be blank.");
		}
		return trimmed;
	}
}
