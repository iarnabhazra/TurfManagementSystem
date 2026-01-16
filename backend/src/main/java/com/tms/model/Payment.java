package com.tms.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "payments")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long bookingId;

    private Double amount;

    private String method;

    @lombok.Builder.Default
    private String status = "PAID";

    @lombok.Builder.Default
    private Instant transactionTime = Instant.now();
}
