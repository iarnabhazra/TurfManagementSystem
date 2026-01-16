package com.tms.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class EquipmentRequest {
    @NotNull
    private Long equipmentId;

    @Min(1)
    private Integer quantity = 1;
}
