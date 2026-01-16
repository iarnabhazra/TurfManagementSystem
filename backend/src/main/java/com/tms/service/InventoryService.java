package com.tms.service;

import com.tms.model.Equipment;
import com.tms.repository.BookingEquipmentRepository;
import com.tms.repository.EquipmentRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class InventoryService {
    private final EquipmentRepository equipmentRepository;
    private final BookingEquipmentRepository bookingEquipmentRepository;

    public InventoryService(EquipmentRepository equipmentRepository, BookingEquipmentRepository bookingEquipmentRepository) {
        this.equipmentRepository = equipmentRepository;
        this.bookingEquipmentRepository = bookingEquipmentRepository;
    }

    // Availability check that considers already reserved quantities in overlapping bookings
    public boolean isEquipmentAvailable(Long equipmentId, LocalDateTime start, LocalDateTime end, int quantity) {
        Equipment e = equipmentRepository.findById(equipmentId).orElse(null);
        if (e == null) return false;

        Long reserved = bookingEquipmentRepository.sumReserved(equipmentId, start, end);
        long available = e.getTotalQuantity() - (reserved == null ? 0L : reserved.longValue());
        return available >= quantity;
    }

    public List<Equipment> listForTurf(Long turfId) {
        return equipmentRepository.findByTurfId(turfId);
    }
}
