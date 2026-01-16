package com.tms.controller;

import com.tms.model.Role;
import com.tms.model.User;
import com.tms.repository.UserRepository;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Dev-only controller to bootstrap an initial admin user when enabled via property
 * Property: tms.dev.enable-bootstrap=true
 */
@RestController
@RequestMapping("/api/auth")
@ConditionalOnProperty(name = "tms.dev.enable-bootstrap", havingValue = "true")
public class BootstrapController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public BootstrapController(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/bootstrap-admin")
    public ResponseEntity<?> bootstrapAdmin(@RequestBody Map<String, String> body){
        try{
            // If an admin already exists, return conflict
            boolean anyAdmin = userRepository.findAll().stream().anyMatch(u -> u.getRole() == Role.ADMIN);
            if (anyAdmin) return ResponseEntity.status(409).body(Map.of("message","admin already exists"));

            String username = body.get("username");
            String email = body.get("email");
            String password = body.get("password");
            if (password == null || password.isBlank()) return ResponseEntity.badRequest().body(Map.of("message","password required"));
            if (username == null || username.isBlank()) username = email;

            User user = User.builder()
                    .username(username)
                    .email(email)
                    .password(passwordEncoder.encode(password))
                    .role(Role.ADMIN)
                    .build();

            userRepository.save(user);
            return ResponseEntity.ok(Map.of("message","admin created","userId", user.getId()));
        }catch(Exception ex){
            return ResponseEntity.status(500).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/admin-exists")
    public ResponseEntity<?> adminExistsPost(){
        // POST fallback for clients that cannot call GET due to CORS/options
        boolean anyAdmin = userRepository.existsByRole(Role.ADMIN);
        return ResponseEntity.ok(Map.of("exists", anyAdmin));
    }

    @GetMapping("/admin-exists")
    public ResponseEntity<?> adminExists(){
        boolean anyAdmin = userRepository.existsByRole(Role.ADMIN);
        return ResponseEntity.ok(Map.of("exists", anyAdmin));
    }
}
