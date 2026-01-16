package com.tms.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long turfId;

    private Long userId;

    private LocalDateTime startTime;

    private LocalDateTime endTime;

    @lombok.Builder.Default
    private String status = "CONFIRMED";

    @lombok.Builder.Default
    private Double basePrice = 0.0;

    @lombok.Builder.Default
    private Instant createdAt = Instant.now();
    
    // booking expires if not paid by this time (for PENDING bookings)
    private Instant expireAt;
}
