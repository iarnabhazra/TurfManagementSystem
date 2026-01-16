package com.tms.controller;

import com.tms.service.BookingService;
import com.tms.repository.UserRepository;
import com.tms.model.User;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.http.ResponseEntity;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final BookingService bookingService;
    private final UserRepository userRepository;

    public BookingController(BookingService bookingService, UserRepository userRepository) {
        this.bookingService = bookingService;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody com.tms.dto.CreateBookingDto request) {
        try {
            // convert DTO -> domain Booking + equipment requests
            com.tms.model.Booking booking = new com.tms.model.Booking();
            if (request == null || request.getBooking() == null) {
                return ResponseEntity.badRequest().body("booking data required");
            }
            com.tms.dto.BookingDto b = request.getBooking();
            booking.setTurfId(b.getTurfId());
            // infer user from security context (username set by JwtAuthFilter)
            String principal = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
            if (principal == null) return ResponseEntity.status(401).body(Map.of("message", "authentication required"));
            User user = userRepository.findByUsername(principal).orElse(null);
            if (user == null) return ResponseEntity.status(401).body(Map.of("message", "authenticated user not found"));
            booking.setUserId(user.getId());
            booking.setStartTime(b.getStartTime());
            booking.setEndTime(b.getEndTime());
            booking.setBasePrice(b.getBasePrice());

            com.tms.dto.BookingRequest svcReq = new com.tms.dto.BookingRequest();
            svcReq.setBooking(booking);
            svcReq.setEquipment(request.getEquipment());

            var created = bookingService.createBooking(svcReq);
            return ResponseEntity.ok(created);
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(409).body(ex.getMessage());
        }
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestParam(required = false) Long userId) {
        if (userId != null) {
            return ResponseEntity.ok(bookingService.getBookingsForUser(userId));
        }
        return ResponseEntity.ok(bookingService.getAllBookings());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("message", "id required"));
        var b = bookingService.getBookingById(id);
        if (b == null) return ResponseEntity.status(404).body(Map.of("message", "booking not found"));
        return ResponseEntity.ok(b);
    }

    @GetMapping("/{id}/equipment")
    public ResponseEntity<?> bookingEquipment(@PathVariable Long id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("message", "id required"));
        var rows = bookingService.getBookingEquipmentDetails(id);
        return ResponseEntity.ok(rows);
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<?> cancel(@PathVariable Long id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("message", "id required"));
            var cancelled = bookingService.cancelBooking(id);
            return ResponseEntity.ok(cancelled);
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(409).body(ex.getMessage());
        }
    }
}
