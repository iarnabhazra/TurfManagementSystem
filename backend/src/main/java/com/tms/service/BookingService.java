package com.tms.service;

import com.tms.dto.BookingRequest;
import com.tms.dto.EquipmentRequest;
import com.tms.model.Booking;
import com.tms.model.BookingEquipment;
import com.tms.model.BookingEquipment.BookingEquipmentId;
import com.tms.model.Equipment;
import com.tms.repository.BookingEquipmentRepository;
import com.tms.repository.BookingRepository;
import com.tms.repository.EquipmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class BookingService {
    private final BookingRepository bookingRepository;
    private final EquipmentRepository equipmentRepository;
    private final InventoryService inventoryService;
    private final BookingEquipmentRepository bookingEquipmentRepository;
    private final com.tms.repository.PaymentRepository paymentRepository;

    public BookingService(BookingRepository bookingRepository, EquipmentRepository equipmentRepository, InventoryService inventoryService, BookingEquipmentRepository bookingEquipmentRepository, com.tms.repository.PaymentRepository paymentRepository) {
        this.bookingRepository = bookingRepository;
        this.equipmentRepository = equipmentRepository;
        this.inventoryService = inventoryService;
        this.bookingEquipmentRepository = bookingEquipmentRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional
    public Booking createBooking(BookingRequest request) {
        Booking booking = request.getBooking();

        // conflict detection for turf
        List<Booking> conflicts = bookingRepository.findByTurfIdAndStartTimeLessThanEqualAndEndTimeGreaterThanEqual(
                booking.getTurfId(), booking.getEndTime(), booking.getStartTime());
        if (!conflicts.isEmpty()) {
            throw new IllegalStateException("Slot already booked");
        }

        // check equipment availability
        if (request.getEquipment() != null) {
            for (EquipmentRequest er : request.getEquipment()) {
                boolean ok = inventoryService.isEquipmentAvailable(er.getEquipmentId(), booking.getStartTime(), booking.getEndTime(), er.getQuantity());
                if (!ok) throw new IllegalStateException("Equipment not available: " + er.getEquipmentId());
            }
        }

        // mark as pending until payment received; set expireAt 15 minutes from creation
        booking.setStatus("PENDING");
        booking.setCreatedAt(java.time.Instant.now());
        booking.setExpireAt(booking.getCreatedAt().plus(java.time.Duration.ofMinutes(15)));

        Booking saved = bookingRepository.save(booking);

        // persist booking_equipment rows and (optionally) reserve quantities
        if (request.getEquipment() != null) {
            for (EquipmentRequest er : request.getEquipment()) {
                Equipment e = equipmentRepository.findById(er.getEquipmentId()).orElse(null);
                if (e == null) continue;

                // compute price: use hourly price * duration hours * quantity as simple model
                double hours = Math.max(1.0, Duration.between(booking.getStartTime(), booking.getEndTime()).toMinutes() / 60.0);
                double price = e.getHourlyPrice() * hours * er.getQuantity();

                BookingEquipment be = BookingEquipment.builder()
                        .id(new BookingEquipmentId(saved.getId(), e.getId()))
                        .quantity(er.getQuantity())
                        .price(price)
                        .build();

                bookingEquipmentRepository.save(be);
            }
        }

        return saved;
    }

    @Transactional
    public Booking cancelBooking(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId).orElseThrow(() -> new IllegalStateException("Booking not found"));
        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            throw new IllegalStateException("Booking already cancelled");
        }

        // compute refund (if any)
        double totalPaid = 0.0;
        if (booking.getBasePrice() != null) totalPaid += booking.getBasePrice();

        var rows = bookingEquipmentRepository.findByBookingIdRaw(bookingId);
        for (var m : rows) {
            Object priceObj = m.get("price");
            if (priceObj instanceof Number) totalPaid += ((Number) priceObj).doubleValue();
            else if (priceObj != null) {
                try { totalPaid += Double.parseDouble(priceObj.toString()); } catch (Exception ignored) {}
            }
        }

        double refund = 0.0;
        try {
            refund = new com.tms.service.CancellationPolicyService().computeRefundAmount(booking, totalPaid);
        } catch (Exception ex) {
            // if policy service fails, default to 0
            refund = 0.0;
        }

        // Delete booking equipment reservations
        bookingEquipmentRepository.deleteByBookingId(bookingId);

        booking.setStatus("CANCELLED");
        Booking saved = bookingRepository.save(booking);

        // create refund payment record (simulation)
        if (refund > 0) {
            com.tms.model.Payment p = com.tms.model.Payment.builder()
                    .bookingId(saved.getId())
                    .amount(refund)
                    .method("REFUND_SIM")
                    .status("REFUNDED")
                    .build();
            // persist
            try {
                paymentRepository.save(p);
            } catch (Exception ignored) {}
        }

        return saved;
    }

    // helper used by controller
    public java.util.List<Booking> getBookingsForUser(Long userId) {
        return bookingRepository.findByUserId(userId);
    }

    public java.util.List<Booking> getAllBookings() {
        return bookingRepository.findAll();
    }

    public Booking getBookingById(Long id) {
        return bookingRepository.findById(id).orElse(null);
    }

    public java.util.List<java.util.Map<String, Object>> getBookingEquipmentDetails(Long bookingId) {
        return bookingEquipmentRepository.findByBookingIdRaw(bookingId);
    }
}
