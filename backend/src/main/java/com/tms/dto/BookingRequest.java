package com.tms.dto;

import com.tms.model.Booking;
import lombok.Data;

import java.util.List;

@Data
public class BookingRequest {
    private Booking booking;
    private List<EquipmentRequest> equipment;
}
