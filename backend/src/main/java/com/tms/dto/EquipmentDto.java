package com.tms.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class EquipmentDto {
    private Long id;

    @NotNull
    private Long turfId;

    @NotBlank
    private String name;

    @Min(0)
    private Integer totalQuantity = 0;

    @Min(0)
    private Double hourlyPrice = 0.0;

    @Min(0)
    private Double flatPrice = 0.0;
}
