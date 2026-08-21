package com.skillora.config;

import com.skillora.security.CustomUserDetailsService;
import com.skillora.security.JwtAuthFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final CustomUserDetailsService userDetailsService;
    private final JwtAuthFilter jwtAuthFilter;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {

        http
            .csrf(csrf -> csrf.disable())

            .cors(cors -> cors.configurationSource(corsConfigurationSource()))

            .sessionManagement(sm ->
                sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .authorizeHttpRequests(auth -> auth

                // Authentication
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/api/files/download/**").permitAll()

                // Admin
                .requestMatchers("/api/admin/**")
                .hasRole("ADMIN")

                // Client - Projects
                .requestMatchers(
                    org.springframework.http.HttpMethod.POST,
                    "/api/projects"
                ).hasRole("CLIENT")

                .requestMatchers(
                    org.springframework.http.HttpMethod.PUT,
                    "/api/projects/**"
                ).hasRole("CLIENT")

                .requestMatchers(
                    org.springframework.http.HttpMethod.DELETE,
                    "/api/projects/**"
                ).hasRole("CLIENT")

                // ==============================
                // PROPOSALS
                // ==============================

                // Freelancer submits proposal
                .requestMatchers(
                    org.springframework.http.HttpMethod.POST,
                    "/api/proposals"
                ).hasRole("FREELANCER")

                // Freelancer views own proposals
                .requestMatchers(
                    org.springframework.http.HttpMethod.GET,
                    "/api/proposals/my"
                ).hasRole("FREELANCER")

                // Client/Freelancer can view project proposals
                .requestMatchers(
                    org.springframework.http.HttpMethod.GET,
                    "/api/projects/*/proposals"
                ).hasAnyRole("FREELANCER", "CLIENT")

                // Client accepts proposal
                .requestMatchers(
                    org.springframework.http.HttpMethod.PUT,
                    "/api/proposals/*/accept"
                ).hasRole("CLIENT")

                // Client rejects proposal
                .requestMatchers(
                    org.springframework.http.HttpMethod.PUT,
                    "/api/proposals/*/reject"
                ).hasRole("CLIENT")

                // ==============================
                // PAYMENTS
                // ==============================

                // Client, Freelancer and Admin can VIEW payments/earnings
                .requestMatchers(
                    org.springframework.http.HttpMethod.GET,
                    "/api/payments"
                ).hasAnyRole("CLIENT", "FREELANCER", "ADMIN")

                // Only Client can MAKE a payment
                .requestMatchers(
                    org.springframework.http.HttpMethod.POST,
                    "/api/payments"
                ).hasRole("CLIENT")

                // Everything else requires login
                .anyRequest().authenticated()
            )

            .authenticationProvider(authenticationProvider())

            .addFilterBefore(
                jwtAuthFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
            List.of(
                "http://localhost:5173",
                "http://localhost:3000"
            )
        );

        configuration.setAllowedMethods(
            List.of(
                "GET",
                "POST",
                "PUT",
                "DELETE",
                "PATCH",
                "OPTIONS"
            )
        );

        configuration.setAllowedHeaders(
            List.of("*")
        );

        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
            "/**",
            configuration
        );

        return source;
    }
}
