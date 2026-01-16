package com.tms.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class BookingDto {
    private Long id;

    @NotNull
    private Long turfId;

    // userId will be inferred from authenticated principal on the server side
    private Long userId;

    @NotNull
    @Future
    private LocalDateTime startTime;

    @NotNull
    private LocalDateTime endTime;

    private Double basePrice = 0.0;
}
