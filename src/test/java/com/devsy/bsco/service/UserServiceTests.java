package com.devsy.bsco.service;

import com.devsy.bsco.dto.UserRequest;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.repository.FavoriteRepository;
import com.devsy.bsco.repository.ReviewRepository;
import com.devsy.bsco.repository.UserRepository;
import com.devsy.bsco.validation.TurkishAddressValidator;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class UserServiceTests {
	private final UserRepository userRepository = mock(UserRepository.class);
	private final CustomerOrderRepository orderRepository = mock(CustomerOrderRepository.class);
	private final ReviewRepository reviewRepository = mock(ReviewRepository.class);
	private final FavoriteRepository favoriteRepository = mock(FavoriteRepository.class);
	private final TurkishAddressValidator addressValidator = mock(TurkishAddressValidator.class);
	private final PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
	private final UserService service = new UserService(
			userRepository, orderRepository, reviewRepository, favoriteRepository, addressValidator, passwordEncoder);

	@Test
	void onlyUpdatesNonNullProfileFieldsAndDoesNotChangeEmail() {
		User user = new User();
		UUID id = UUID.randomUUID();
		user.setId(id);
		user.setEmail("original@example.com");
		user.setName("Original");
		user.setSurname("Surname");
		user.setPasswordHash("unchanged-password-hash");
		when(userRepository.findById(id)).thenReturn(Optional.of(user));
		when(addressValidator.isValid("Ankara", "Çankaya")).thenReturn(true);

		User updated = service.update(id,
				new UserRequest("Changed", null, null, "New address", "Ankara", "Çankaya", null));

		assertThat(updated.getName()).isEqualTo("Changed");
		assertThat(updated.getSurname()).isEqualTo("Surname");
		assertThat(updated.getEmail()).isEqualTo("original@example.com");
		assertThat(updated.getPasswordHash()).isEqualTo("unchanged-password-hash");
		assertThat(updated.getAddress()).isEqualTo("New address");
		assertThat(updated.getCity()).isEqualTo("Ankara");
		assertThat(updated.getDistrict()).isEqualTo("Çankaya");
	}

	@Test
	void rejectsBlankValuesForFieldsBeingUpdated() {
		UUID id = UUID.randomUUID();
		User user = new User();
		user.setId(id);
		when(userRepository.findById(id)).thenReturn(Optional.of(user));

		org.assertj.core.api.Assertions.assertThatThrownBy(
				() -> service.update(id, new UserRequest("  ", null, null, null, null, null, null)))
				.isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
				.hasMessageContaining("Name cannot be blank");
	}

	@Test
	void updatesPasswordThroughRegularUserUpdate() {
		UUID id = UUID.randomUUID();
		User user = new User();
		user.setId(id);
		user.setPasswordHash("encoded-current");
		when(userRepository.findById(id)).thenReturn(Optional.of(user));
		when(passwordEncoder.matches("Current1!", "encoded-current")).thenReturn(true);
		when(passwordEncoder.matches("StrongNew1!", "encoded-current")).thenReturn(false);
		when(passwordEncoder.encode("StrongNew1!")).thenReturn("encoded-new");

		service.update(id, new UserRequest(
				null, null, null, null, null, null, null,
				"StrongNew1!"));

		assertThat(user.getPasswordHash()).isEqualTo("encoded-new");
		verify(userRepository).save(user);
	}

}
