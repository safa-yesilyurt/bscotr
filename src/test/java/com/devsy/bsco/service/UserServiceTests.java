package com.devsy.bsco.service;

import com.devsy.bsco.dto.UserRequest;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.repository.FavoriteRepository;
import com.devsy.bsco.repository.ReviewRepository;
import com.devsy.bsco.repository.UserRepository;
import com.devsy.bsco.validation.TurkishAddressValidator;
import org.junit.jupiter.api.Test;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class UserServiceTests {
	private final UserRepository userRepository = mock(UserRepository.class);
	private final CustomerOrderRepository orderRepository = mock(CustomerOrderRepository.class);
	private final ReviewRepository reviewRepository = mock(ReviewRepository.class);
	private final FavoriteRepository favoriteRepository = mock(FavoriteRepository.class);
	private final TurkishAddressValidator addressValidator = mock(TurkishAddressValidator.class);
	private final UserService service = new UserService(
			userRepository, orderRepository, reviewRepository, favoriteRepository, addressValidator);

	@Test
	void onlyUpdatesNonNullProfileFieldsAndDoesNotChangeEmail() {
		User user = new User();
		UUID id = UUID.randomUUID();
		user.setId(id);
		user.setEmail("original@example.com");
		user.setName("Original");
		user.setSurname("Surname");
		when(userRepository.findById(id)).thenReturn(Optional.of(user));
		when(addressValidator.isValid("Ankara", "Çankaya")).thenReturn(true);

		User updated = service.update(id,
				new UserRequest("Changed", null, null, "New address", "Ankara", "Çankaya", null));

		assertThat(updated.getName()).isEqualTo("Changed");
		assertThat(updated.getSurname()).isEqualTo("Surname");
		assertThat(updated.getEmail()).isEqualTo("original@example.com");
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
}
