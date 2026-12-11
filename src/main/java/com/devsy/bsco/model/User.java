package com.devsy.bsco.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.time.Instant;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class User implements UserDetails {
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(nullable = false, unique = true, length = 320)
	private String email;

	@Column(nullable = false, length = 10)
	@Enumerated(EnumType.STRING)
	private Role role;

	@Column(nullable = false, length = 100)
	private String name;

	@Column(nullable = false, length = 100)
	private String surname;

	@Column(nullable = false, length = 16)
	private String telephoneNumber;

	@Column(nullable = false, length = 500)
	private String address;

	@Column(length = 100)
	private String city;

	@Column(length = 100)
	private String district;

	@Column(length = 5)
	private String postalCode;

	@Column(nullable = false, length = 100)
	private String passwordHash;

	@Column(nullable = false, columnDefinition = "boolean default false")
	private boolean marketingEmailsAllowed;

	@Column(unique = true, length = 36)
	private String marketingUnsubscribeToken;

	@Column
	private Instant marketingConsentAt;

	@Override
	public Collection<? extends GrantedAuthority> getAuthorities() {
		if (role == Role.ADMIN) {
			return List.of(new SimpleGrantedAuthority("ROLE_ADMIN"), new SimpleGrantedAuthority("ROLE_CUSTOMER"));
		}
		return List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER"));
	}

	@Override
	public String getPassword() {
		return passwordHash;
	}

	@Override
	public String getUsername() {
		return email;
	}

	@Override
	public boolean isAccountNonExpired() {
		return true;
	}

	@Override
	public boolean isAccountNonLocked() {
		return true;
	}

	@Override
	public boolean isCredentialsNonExpired() {
		return true;
	}

	@Override
	public boolean isEnabled() {
		return true;
	}
}
