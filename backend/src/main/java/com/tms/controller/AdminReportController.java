package com.tms.controller;

import com.tms.model.Booking;
import com.tms.model.Payment;
import com.tms.model.Turf;
import com.tms.repository.BookingRepository;
import com.tms.repository.PaymentRepository;
import com.tms.repository.TurfRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/reports")
@PreAuthorize("hasRole('ADMIN')")
public class AdminReportController {

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final TurfRepository turfRepository;

    public AdminReportController(BookingRepository bookingRepository, PaymentRepository paymentRepository, TurfRepository turfRepository) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.turfRepository = turfRepository;
    }

    @GetMapping("/utilization-agg")
    public ResponseEntity<?> utilizationAgg(@RequestParam(required = false) String startDate, @RequestParam(required = false) String endDate){
        try{
            java.time.LocalDate sDate = startDate == null ? java.time.LocalDate.now() : java.time.LocalDate.parse(startDate);
            java.time.LocalDate eDate = endDate == null ? sDate : java.time.LocalDate.parse(endDate);
            // compute instant range for SQL query using start of day to end of day
            java.time.Instant rangeStart = sDate.atStartOfDay(java.time.ZoneOffset.UTC).toInstant();
            java.time.Instant rangeEnd = eDate.atTime(LocalTime.MAX).atZone(java.time.ZoneOffset.UTC).toInstant();

            List<Object[]> booked = bookingRepository.bookedMinutesPerTurf(rangeStart, rangeEnd);
            List<Turf> turfs = turfRepository.findAll();
            java.util.List<Map<String,Object>> result = new java.util.ArrayList<>();
            for (Turf t: turfs){
                // find booked minutes from query result
                long bookedMinutes = 0L;
                for(Object[] row: booked){
                    if(row == null) continue;
                    Number idNum = (Number) row[0];
                    if(idNum == null) continue;
                    long id = idNum.longValue();
                    if(id != t.getId()) continue;
                    Number minutesNum = (Number) row[2];
                    bookedMinutes = minutesNum == null ? 0L : minutesNum.longValue();
                    break;
                }

                double availableHours = 0.0;
                for (java.time.LocalDate d = sDate; !d.isAfter(eDate); d = d.plusDays(1)){
                    java.time.LocalTime open = t.getOpeningTime() == null ? LocalTime.of(8,0) : t.getOpeningTime();
                    java.time.LocalTime close = t.getClosingTime() == null ? LocalTime.of(20,0) : t.getClosingTime();
                    double hours = java.time.Duration.between(open, close).toMinutes() / 60.0;
                    availableHours += Math.max(0, hours);
                }

                double bookedHours = bookedMinutes / 60.0;
                double utilization = availableHours <= 0 ? 0.0 : Math.min(100.0, (bookedHours / availableHours) * 100.0);
                result.add(Map.of(
                        "turfId", t.getId(),
                        "turfName", t.getName(),
                        "availableHours", availableHours,
                        "bookedHours", bookedHours,
                        "utilizationPct", Math.round(utilization*100.0)/100.0
                ));
            }

            return ResponseEntity.ok(Map.of("start", sDate.toString(), "end", eDate.toString(), "perTurf", result));
        }catch(Exception ex){
            return ResponseEntity.status(500).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/revenue-agg")
    public ResponseEntity<?> revenueAgg(@RequestParam String start, @RequestParam String end, @RequestParam(required = false) String groupBy, @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size){
        try{
            Instant s = start == null ? Instant.EPOCH : Instant.parse(start);
            Instant e = end == null ? Instant.now() : Instant.parse(end);
            Pageable pageable = PageRequest.of(Math.max(0,page), Math.max(1,size));
            if ("turf".equalsIgnoreCase(groupBy)){
                Page<Object[]> p = paymentRepository.revenueByTurf(s,e,pageable);
                java.util.List<Map<String,Object>> items = new java.util.ArrayList<>();
                for(Object[] row: p.getContent()){
                    Number idNum = (Number) row[0];
                    String name = row[1] == null ? "" : row[1].toString();
                    Number rev = (Number) row[2];
                    items.add(Map.of("turfId", idNum.longValue(), "turfName", name, "revenue", rev == null ? 0.0 : rev.doubleValue()));
                }
                return ResponseEntity.ok(Map.of("total", p.getTotalElements(), "page", p.getNumber(), "size", p.getSize(), "items", items));
            } else {
                // default: group by day
                Page<Object[]> p = paymentRepository.revenueByDay(s,e,pageable);
                java.util.List<Map<String,Object>> items = new java.util.ArrayList<>();
                for(Object[] row: p.getContent()){
                    String day = row[0] == null ? "" : row[0].toString();
                    Number rev = (Number) row[1];
                    items.add(Map.of("date", day, "revenue", rev == null ? 0.0 : rev.doubleValue()));
                }
                return ResponseEntity.ok(Map.of("total", p.getTotalElements(), "page", p.getNumber(), "size", p.getSize(), "items", items));
            }
        }catch(Exception ex){
            return ResponseEntity.status(500).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/utilization")
    public ResponseEntity<?> utilization(@RequestParam(required = false) String date){
        try{
            LocalDate startDate;
            LocalDate endDate;
            if (date == null){
                startDate = LocalDate.now();
                endDate = startDate;
            } else {
                startDate = LocalDate.parse(date);
                endDate = startDate;
            }

            // For each turf compute available hours and booked hours in the date range
            List<Turf> turfs = turfRepository.findAll();
            java.util.List<Map<String,Object>> result = new java.util.ArrayList<>();
            for (Turf t: turfs){
                double availableHours = 0.0;
                double bookedHours = 0.0;
                for (LocalDate d = startDate; !d.isAfter(endDate); d = d.plusDays(1)){
                    java.time.LocalTime open = t.getOpeningTime() == null ? LocalTime.of(8,0) : t.getOpeningTime();
                    java.time.LocalTime close = t.getClosingTime() == null ? LocalTime.of(20,0) : t.getClosingTime();
                    double hours = java.time.Duration.between(open, close).toMinutes() / 60.0;
                    availableHours += Math.max(0, hours);
                }

                // sum booked hours by scanning bookings for this turf and counting overlap with date range
                List<Booking> bookings = bookingRepository.findByTurfId(t.getId());
                LocalDateTime rangeStart = startDate.atStartOfDay();
                LocalDateTime rangeEnd = endDate.atTime(LocalTime.MAX);
                for (Booking b: bookings){
                    // overlap check
                    LocalDateTime s = b.getStartTime();
                    LocalDateTime e = b.getEndTime();
                    if (s == null || e == null) continue;
                    LocalDateTime overlapStart = s.isAfter(rangeStart) ? s : rangeStart;
                    LocalDateTime overlapEnd = e.isBefore(rangeEnd) ? e : rangeEnd;
                    if (overlapEnd.isAfter(overlapStart)){
                        bookedHours += java.time.Duration.between(overlapStart, overlapEnd).toMinutes() / 60.0;
                    }
                }

                double utilization = availableHours <= 0 ? 0.0 : Math.min(100.0, (bookedHours / availableHours) * 100.0);
                result.add(Map.of(
                        "turfId", t.getId(),
                        "turfName", t.getName(),
                        "availableHours", availableHours,
                        "bookedHours", bookedHours,
                        "utilizationPct", Math.round(utilization*100.0)/100.0
                ));
            }

            return ResponseEntity.ok(Map.of("start", startDate.toString(), "end", endDate.toString(), "perTurf", result));
        }catch(Exception ex){
            return ResponseEntity.status(500).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/revenue")
    public ResponseEntity<?> revenue(@RequestParam(required = false) String start, @RequestParam(required = false) String end, @RequestParam(required = false) String groupBy){
        try{
            Instant s = start == null ? Instant.EPOCH : Instant.parse(start);
            Instant e = end == null ? Instant.now() : Instant.parse(end);
            List<Payment> payments = paymentRepository.findAll();
            java.util.Map<String, Double> byKey = new java.util.HashMap<>();
            double total = 0.0;
            for (Payment p: payments){
                if (p.getTransactionTime().isBefore(s) || p.getTransactionTime().isAfter(e)) continue;
                total += p.getAmount();
                if ("turf".equalsIgnoreCase(groupBy)){
                    Long bookingId = p.getBookingId();
                    bookingRepository.findById(bookingId).ifPresent(b -> {
                        String key = String.valueOf(b.getTurfId());
                        byKey.put(key, byKey.getOrDefault(key, 0.0) + p.getAmount());
                    });
                } else if ("day".equalsIgnoreCase(groupBy)){
                    String key = p.getTransactionTime().toString().substring(0,10);
                    byKey.put(key, byKey.getOrDefault(key, 0.0) + p.getAmount());
                }
            }
            if (groupBy == null) return ResponseEntity.ok(Map.of("totalRevenue", total, "currency", "INR"));
            return ResponseEntity.ok(Map.of("totalRevenue", total, "by", byKey));
        }catch(Exception ex){
            return ResponseEntity.status(500).body(Map.of("message", ex.getMessage()));
        }
    }
}
