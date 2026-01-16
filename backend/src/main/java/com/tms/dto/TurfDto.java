package com.tms.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.time.LocalTime;

@Data
public class TurfDto {
    private Long id;

    private Long ownerId;

    @NotBlank
    private String name;

    private String address;

    private String city;

    private String sport;

    private String photos;

    private String amenities;

    private LocalTime openingTime;

    private LocalTime closingTime;

    private Integer defaultSlotMinutes = 60;
    private Double lat;
    private Double lng;
    private Double pricePerHour;
}
