package com.devsy.bsco.dto;

public record AuthResponse(String accessToken, String tokenType, long expiresIn, UserResponse user) {
}
