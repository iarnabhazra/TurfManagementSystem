package com.tms.controller;

import com.tms.model.Booking;
import com.tms.model.Equipment;
import com.tms.model.Role;
import com.tms.model.Turf;
import com.tms.model.User;
import com.tms.repository.BookingRepository;
import com.tms.repository.EquipmentRepository;
import com.tms.repository.TurfRepository;
import com.tms.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Objects;

/**
 * Dev-only helper to seed sample data. This endpoint is exposed under `/api/auth/dev/seed`
 * and should only be used in local development.
 */
@RestController
@RequestMapping("/api/auth/dev")
public class DevController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TurfRepository turfRepository;
    private final EquipmentRepository equipmentRepository;
    private final BookingRepository bookingRepository;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    public DevController(UserRepository userRepository, PasswordEncoder passwordEncoder, TurfRepository turfRepository, EquipmentRepository equipmentRepository, BookingRepository bookingRepository, org.springframework.jdbc.core.JdbcTemplate jdbcTemplate) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.turfRepository = turfRepository;
        this.equipmentRepository = equipmentRepository;
        this.bookingRepository = bookingRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostMapping("/seed")
    public ResponseEntity<?> seed() {
        try {
            // create or get owner
            String ownerEmail = "owner@example.com";
            User owner = userRepository.findByEmail(ownerEmail).orElse(null);
            if (owner == null) {
                owner = User.builder()
                        .username("owner")
                        .email(ownerEmail)
                        .password(passwordEncoder.encode("ownerpass"))
                        .role(Role.OWNER)
                        .build();
                owner = Objects.requireNonNull(userRepository.save(owner));
                userRepository.flush();
            }
            // ensure an owners row exists that references the user id (owners.id -> users.id FK)
            try {
                jdbcTemplate.update("INSERT INTO owners (id, name) VALUES (?, ?)", owner.getId(), owner.getUsername());
            } catch (Exception ignore) {
                // ignore duplicate key / any issue; owner row might already exist
            }

            // create or get customer
            String userEmail = "user@example.com";
            User customer = userRepository.findByEmail(userEmail).orElse(null);
            if (customer == null) {
                customer = User.builder()
                        .username("demo_user")
                        .email(userEmail)
                        .password(passwordEncoder.encode("userpass"))
                        .role(Role.USER)
                        .build();
                customer = Objects.requireNonNull(userRepository.save(customer));
            }

            // create turf
                Turf turf = Turf.builder()
                    .ownerId(owner.getId())
                    .name("Demo Turf")
                    .address("123 Demo St")
                    .city("Sample City")
                    .sport("Football")
                    .photos("[]")
                    .amenities("[]")
                    // sample coordinates (New Delhi) for demo map markers
                    .lat(28.6139)
                    .lng(77.2090)
                    .build();
                turf = Objects.requireNonNull(turfRepository.save(turf));

            // create equipment
            Equipment e1 = Equipment.builder()
                    .turfId(turf.getId())
                    .name("Football")
                    .totalQuantity(10)
                    .hourlyPrice(20.0)
                    .flatPrice(0.0)
                    .build();
            e1 = Objects.requireNonNull(equipmentRepository.save(e1));

            Equipment e2 = Equipment.builder()
                    .turfId(turf.getId())
                    .name("Goal Net")
                    .totalQuantity(2)
                    .hourlyPrice(50.0)
                    .flatPrice(0.0)
                    .build();
            e2 = Objects.requireNonNull(equipmentRepository.save(e2));

            // create a pending booking for the demo user (starts in 1 hour, lasts 1 hour)
            LocalDateTime start = LocalDateTime.now().plusHours(1);
            LocalDateTime end = start.plusHours(1);
            Instant createdAt = Instant.now();
            Booking b = Booking.builder()
                    .turfId(turf.getId())
                    .userId(customer.getId())
                    .startTime(start)
                    .endTime(end)
                    .status("PENDING")
                    .basePrice(100.0)
                    .createdAt(createdAt)
                    .expireAt(createdAt.plusSeconds(60 * 15))
                    .build();
            b = Objects.requireNonNull(bookingRepository.save(b));

            return ResponseEntity.ok(Map.of(
                    "ownerId", owner.getId(),
                    "userId", customer.getId(),
                    "turfId", turf.getId(),
                    "equipment", java.util.List.of(e1, e2),
                    "booking", b
            ));
        } catch (Exception ex) {
            return ResponseEntity.status(500).body(Map.of("message", ex.getMessage()));
        }
    }
}
