package com.tms.service;

import com.tms.model.Booking;
import com.tms.repository.BookingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

@Component
public class BookingExpiryService {
    private final BookingRepository bookingRepository;
    private final BookingService bookingService;
    private final Logger log = LoggerFactory.getLogger(BookingExpiryService.class);

    public BookingExpiryService(BookingRepository bookingRepository, BookingService bookingService) {
        this.bookingRepository = bookingRepository;
        this.bookingService = bookingService;
    }

    // run every minute and expire pending bookings
    @Scheduled(fixedDelay = 60_000L)
    public void expirePendingBookings(){
        try{
            Instant now = Instant.now();
            List<Booking> expired = bookingRepository.findByStatusAndExpireAtBefore("PENDING", now);
            for(Booking b : expired){
                try{
                    log.info("Expiring booking id={}", b.getId());
                    bookingService.cancelBooking(b.getId());
                }catch(Exception ex){
                    log.warn("Failed to expire booking {}: {}", b.getId(), ex.getMessage());
                }
            }
        }catch(Exception ex){
            log.error("Error while expiring bookings: {}", ex.getMessage());
        }
    }
}
