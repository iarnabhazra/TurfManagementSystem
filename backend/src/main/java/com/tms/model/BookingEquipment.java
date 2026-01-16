package com.tms.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "booking_equipment")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingEquipment {
    @EmbeddedId
    private BookingEquipmentId id;

    private Integer quantity;

    private Double price;

    @Embeddable
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BookingEquipmentId {
        private Long bookingId;
        private Long equipmentId;
    }
}
