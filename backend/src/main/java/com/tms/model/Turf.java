package com.tms.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalTime;

@Entity
@Table(name = "turfs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Turf {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long ownerId;

    private String name;

    private String address;

    private String city;

    private String sport;

    @Column(columnDefinition = "text")
    private String photos;

    @Column(columnDefinition = "text")
    private String amenities;

    private LocalTime openingTime;

    private LocalTime closingTime;

    @lombok.Builder.Default
    private Integer defaultSlotMinutes = 60;
    
    // optional coordinates for map display
    private Double lat;
    private Double lng;
    
    // hourly price for turf (INR)
    private Double pricePerHour;
}
