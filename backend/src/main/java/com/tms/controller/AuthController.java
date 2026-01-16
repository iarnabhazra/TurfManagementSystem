package com.tms.controller;

import com.tms.model.Role;
import com.tms.model.User;
import com.tms.model.Owner;
import com.tms.repository.UserRepository;
import com.tms.repository.OwnerRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import com.tms.security.JwtUtils;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final OwnerRepository ownerRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtils jwtUtils;

    public AuthController(UserRepository userRepository, OwnerRepository ownerRepository, PasswordEncoder passwordEncoder, AuthenticationManager authenticationManager, JwtUtils jwtUtils) {
        this.userRepository = userRepository;
        this.ownerRepository = ownerRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtils = jwtUtils;
    }

    @PostMapping("/register-owner")
    public ResponseEntity<?> registerOwner(@Valid @RequestBody Map<String, String> body){
        if (body == null) return ResponseEntity.badRequest().body(Map.of("message", "request body required"));
        String username = body.get("username");
        String email = body.get("email");
        String password = body.get("password");
        String name = body.get("name");
        String phone = body.get("phone");

        if (password == null || password.isBlank()) return ResponseEntity.badRequest().body(Map.of("message", "password required"));
        if (username == null || username.isBlank()) username = email;

        if (username != null && userRepository.findByUsername(username).isPresent()) return ResponseEntity.badRequest().body(Map.of("message","Username already taken"));
        if (email != null && userRepository.findByEmail(email).isPresent()) return ResponseEntity.badRequest().body(Map.of("message","Email already registered"));

        User user = User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(Role.OWNER)
                .build();

        userRepository.save(user);
        // create owner record mapping to users.id
        Owner owner = Owner.builder().id(user.getId()).name(name == null ? username : name).phone(phone).build();
        ownerRepository.save(owner);

        return ResponseEntity.ok(Map.of("message","owner registered","userId", user.getId(), "ownerId", owner.getId()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/register-admin")
    public ResponseEntity<?> registerAdmin(@Valid @RequestBody Map<String, String> body){
        if (body == null) return ResponseEntity.badRequest().body(Map.of("message", "request body required"));
        String username = body.get("username");
        String email = body.get("email");
        String password = body.get("password");

        if (password == null || password.isBlank()) return ResponseEntity.badRequest().body(Map.of("message", "password required"));
        if (username == null || username.isBlank()) username = email;

        if (username != null && userRepository.findByUsername(username).isPresent()) return ResponseEntity.badRequest().body(Map.of("message","Username already taken"));
        if (email != null && userRepository.findByEmail(email).isPresent()) return ResponseEntity.badRequest().body(Map.of("message","Email already registered"));

        User user = User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(Role.ADMIN)
                .build();

        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message","admin registered","userId", user.getId()));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody Map<String, String> body) {
        if (body == null) return ResponseEntity.badRequest().body(Map.of("message", "request body required"));
        String username = body.get("username");
        String email = body.get("email");
        String password = body.get("password");

        if (password == null || password.isBlank()) return ResponseEntity.badRequest().body(Map.of("message", "password required"));

        // If client didn't provide a username, default to the email
        if (username == null || username.isBlank()) {
            username = email;
        }

        // prevent duplicate username or email registration
        if (username != null && userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username already taken"));
        }
        if (email != null && userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email already registered"));
        }

        User user = User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(Role.USER)
                .build();

        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message", "registered"));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody Map<String, String> body) {
        if (body == null) return ResponseEntity.badRequest().body(Map.of("message", "request body required"));
        String username = body.get("username");
        String email = body.get("email");
        String password = body.get("password");

        if ((username == null || username.isBlank()) && (email == null || email.isBlank())) {
            return ResponseEntity.badRequest().body(Map.of("message", "username or email required"));
        }

        // allow login using email as well as username
        if ((username == null || username.isBlank()) && email != null && !email.isBlank()) {
            username = userRepository.findByEmail(email).map(u -> u.getUsername()).orElse(null);
        }

        if (username == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "username or email required"));
        }

        // Authenticate using AuthenticationManager (authoritative)
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(username, password)
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (Exception ex) {
            return ResponseEntity.status(401).body(Map.of("message", "Invalid credentials"));
        }

        // return token and basic user info
        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) {
            return ResponseEntity.status(500).body(Map.of("message", "user found during auth but missing"));
        }

        String token = jwtUtils.generateJwtToken(username, user.getRole() == null ? "USER" : user.getRole().name());

        return ResponseEntity.ok(Map.of(
                "token", token,
                "userId", user.getId(),
                "email", user.getEmail(),
                "role", user.getRole().name()
        ));
    }
}
