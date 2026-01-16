package com.tms.controller;

import com.tms.dto.TurfDto;
import com.tms.model.Booking;
import com.tms.model.Payment;
import com.tms.model.Turf;
import com.tms.repository.BookingRepository;
import com.tms.repository.PaymentRepository;
import com.tms.repository.TurfRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final TurfRepository turfRepository;

    public AdminController(PaymentRepository paymentRepository, BookingRepository bookingRepository, TurfRepository turfRepository) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.turfRepository = turfRepository;
    }

    @PutMapping("/turf/{id}")
    public ResponseEntity<?> updateTurf(@PathVariable Long id, @RequestBody TurfDto update) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("message", "id is required"));
        Optional<Turf> t = turfRepository.findById(id);
        if (t.isEmpty()) return ResponseEntity.notFound().build();
        Turf exist = t.get();

        // allow admin to update the turf fields (no owner check)
        exist.setOpeningTime(update.getOpeningTime());
        exist.setClosingTime(update.getClosingTime());
        exist.setDefaultSlotMinutes(update.getDefaultSlotMinutes());
        exist.setAmenities(update.getAmenities());
        exist.setPhotos(update.getPhotos());
        exist.setLat(update.getLat());
        exist.setLng(update.getLng());
        if (update.getPricePerHour() != null) exist.setPricePerHour(update.getPricePerHour());
        exist.setName(update.getName());
        exist.setAddress(update.getAddress());
        exist.setCity(update.getCity());
        exist.setSport(update.getSport());

        turfRepository.save(exist);
        return ResponseEntity.ok(exist);
    }

    @PostMapping("/payments/manual")
    public ResponseEntity<?> recordManualPayment(@RequestBody Map<String, Object> body){
        try{
            Long bookingId = Long.valueOf(String.valueOf(body.get("bookingId")));
            Double amount = Double.valueOf(String.valueOf(body.getOrDefault("amount", "0")));
            String method = String.valueOf(body.getOrDefault("method", "MANUAL"));

            Payment p = Payment.builder()
                    .bookingId(bookingId)
                    .amount(amount)
                    .method(method)
                    .status("PAID")
                    .build();
            p = paymentRepository.save(p);

            // mark booking as PAID if present
            bookingRepository.findById(bookingId).ifPresent(b -> {
                b.setStatus("PAID");
                bookingRepository.save(b);
            });

            return ResponseEntity.ok(p);
        }catch(Exception ex){
            return ResponseEntity.status(500).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/bookings")
    public ResponseEntity<?> bookingsForDate(@RequestParam(required = false) String date){
        try{
            if (date == null){
                // return recent bookings
                List<Booking> list = bookingRepository.findAll();
                return ResponseEntity.ok(list);
            }
            LocalDate d = LocalDate.parse(date);
            LocalDateTime start = d.atStartOfDay();
            LocalDateTime end = d.atTime(LocalTime.MAX);
            List<Booking> list = bookingRepository.findByStartTimeBetween(start, end);
            return ResponseEntity.ok(list);
        }catch(Exception ex){
            return ResponseEntity.status(500).body(Map.of("message", ex.getMessage()));
        }
    }
}
