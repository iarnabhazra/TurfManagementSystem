package com.tms.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "equipment")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Equipment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long turfId;

    private String name;

    @lombok.Builder.Default
    private Integer totalQuantity = 0;

    @lombok.Builder.Default
    private Double hourlyPrice = 0.0;

    @lombok.Builder.Default
    private Double flatPrice = 0.0;

    @lombok.Builder.Default
    private Instant createdAt = Instant.now();
}
