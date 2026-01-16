package com.tms.service;

import com.tms.model.Booking;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;

@Service
public class CancellationPolicyService {

    /**
     * Compute refund amount according to simple rules:
     * - If cancelled >24 hours before start => full refund
     * - If cancelled between 4 and 24 hours => 50% refund
     * - If cancelled within 4 hours => no refund
     */
    public double computeRefundAmount(Booking booking, double totalPaid) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime start = booking.getStartTime();
        long minutesBefore = Duration.between(now, start).toMinutes();

        if (minutesBefore > 24 * 60) return totalPaid;
        if (minutesBefore >= 4 * 60) return totalPaid * 0.5;
        return 0.0;
    }
}
