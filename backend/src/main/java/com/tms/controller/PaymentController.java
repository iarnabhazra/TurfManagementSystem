package com.tms.controller;

import com.tms.model.Payment;
import com.tms.model.Booking;
import com.tms.repository.PaymentRepository;
import com.tms.repository.BookingRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;

    public PaymentController(PaymentRepository paymentRepository, BookingRepository bookingRepository) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> pay(@RequestBody Map<String, Object> body) {
        if (body == null) return ResponseEntity.badRequest().body(Map.of("message", "request body required"));
        Long bookingId = body.get("bookingId") == null ? null : Long.valueOf(body.get("bookingId").toString());
        Double amount = body.get("amount") == null ? null : Double.valueOf(body.get("amount").toString());
        String method = body.get("method") == null ? "SIM" : body.get("method").toString();

        if (bookingId == null || amount == null) return ResponseEntity.badRequest().body(Map.of("message", "bookingId and amount required"));

        Booking booking = bookingRepository.findById(bookingId).orElse(null);
        if (booking == null) return ResponseEntity.status(404).body(Map.of("message", "booking not found"));

        Payment p = Payment.builder()
            .bookingId(bookingId)
            .amount(amount)
            .method(method)
            .status("PAID")
            .build();

        paymentRepository.save(p);

        // mark booking as PAID (simple model)
        booking.setStatus("PAID");
        bookingRepository.save(booking);

        return ResponseEntity.ok(p);
    }

    @GetMapping("/{bookingId}")
    public ResponseEntity<?> getForBooking(@PathVariable Long bookingId) {
        return ResponseEntity.ok(paymentRepository.findAll().stream().filter(p -> p.getBookingId()!=null && p.getBookingId().equals(bookingId)).toList());
    }
}
