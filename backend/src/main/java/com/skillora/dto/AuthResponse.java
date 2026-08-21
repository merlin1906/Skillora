package com.skillora.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private String role;
    private Long userId;
    private Long profileId; // clientId or freelancerId, null for admin
    private String name;
}
