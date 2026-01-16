package com.tms.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class CreateBookingDto {
    @NotNull
    @Valid
    private BookingDto booking;

    @Valid
    private List<EquipmentRequest> equipment;
}
