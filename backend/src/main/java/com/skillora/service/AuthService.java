package com.skillora.service;

import com.skillora.dto.AuthResponse;
import com.skillora.dto.LoginRequest;
import com.skillora.dto.RegisterRequest;
import com.skillora.entity.*;
import com.skillora.exception.BadRequestException;
import com.skillora.exception.ResourceNotFoundException;
import com.skillora.repository.ClientRepository;
import com.skillora.repository.FreelancerRepository;
import com.skillora.repository.UserRepository;
import com.skillora.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final ClientRepository clientRepository;
    private final FreelancerRepository freelancerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email is already registered");
        }
        if (request.getRole() == Role.ADMIN) {
            throw new BadRequestException("Admin accounts cannot be self-registered");
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(request.getRole())
                .status(UserStatus.ACTIVE)
                .build();
        user = userRepository.save(user);

        Long profileId;
        if (request.getRole() == Role.CLIENT) {
            Client client = Client.builder().user(user).build();
            profileId = clientRepository.save(client).getId();
        } else {
            Freelancer freelancer = Freelancer.builder()
                    .user(user)
                    .bio(request.getBio())
                    .skills(request.getSkills())
                    .experienceYears(request.getExperienceYears())
                    .approvalStatus(ApprovalStatus.PENDING)
                    .build();
            profileId = freelancerRepository.save(freelancer).getId();
        }

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole().name(), user.getId());

        return AuthResponse.builder()
                .token(token)
                .role(user.getRole().name())
                .userId(user.getId())
                .profileId(profileId)
                .name(user.getName())
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.getStatus() == UserStatus.BLOCKED) {
            throw new BadRequestException("Your account has been blocked. Contact support.");
        }

        Long profileId = null;
        if (user.getRole() == Role.CLIENT) {
            profileId = clientRepository.findByUser(user).map(Client::getId).orElse(null);
        } else if (user.getRole() == Role.FREELANCER) {
            profileId = freelancerRepository.findByUser(user).map(Freelancer::getId).orElse(null);
        }

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole().name(), user.getId());

        return AuthResponse.builder()
                .token(token)
                .role(user.getRole().name())
                .userId(user.getId())
                .profileId(profileId)
                .name(user.getName())
                .build();
    }
}
