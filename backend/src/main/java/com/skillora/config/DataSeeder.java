package com.skillora.config;

import com.skillora.entity.*;
import com.skillora.repository.CategoryRepository;
import com.skillora.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {
    @Bean
    CommandLineRunner seed(UserRepository users, CategoryRepository categories, PasswordEncoder encoder) {
        return args -> {
            if (!users.existsByEmail("admin@skillora.com")) {
                users.save(User.builder().name("Skillora Admin").email("admin@skillora.com")
                        .password(encoder.encode("Admin@123")).role(Role.ADMIN).status(UserStatus.ACTIVE).build());
            }
            String[][] defaults = {
                    {"Web Development","Websites and web applications"},
                    {"Mobile Development","Android and iOS applications"},
                    {"UI/UX Design","Product and interface design"},
                    {"Graphic Design","Branding, illustrations and visual assets"},
                    {"Content Writing","Blogs, copy and technical content"},
                    {"Digital Marketing","SEO, social and performance marketing"},
                    {"Data Science","Analytics, ML and data projects"}
            };
            for (String[] d : defaults) if (!categories.existsByCategoryName(d[0]))
                categories.save(Category.builder().categoryName(d[0]).description(d[1]).build());
        };
    }
}
