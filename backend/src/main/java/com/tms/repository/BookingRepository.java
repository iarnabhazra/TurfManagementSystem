package com.tms.repository;

import com.tms.model.Booking;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.time.Instant;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByTurfIdAndStartTimeLessThanEqualAndEndTimeGreaterThanEqual(Long turfId, LocalDateTime end, LocalDateTime start);
    List<Booking> findByUserId(Long userId);
        List<Booking> findByTurfId(Long turfId);
        List<Booking> findByStartTimeBetween(java.time.LocalDateTime start, java.time.LocalDateTime end);
        List<Booking> findByStatusAndExpireAtBefore(String status, Instant when);

        @Query(value = "SELECT t.id AS turf_id, t.name AS turf_name, COALESCE(SUM(GREATEST(0, TIMESTAMPDIFF(MINUTE, GREATEST(b.start_time, :rangeStart), LEAST(b.end_time, :rangeEnd)))),0) AS booked_minutes " +
                "FROM turfs t LEFT JOIN bookings b ON b.turf_id = t.id AND b.status = 'PAID' AND b.end_time >= :rangeStart AND b.start_time <= :rangeEnd " +
                "GROUP BY t.id, t.name",
                nativeQuery = true)
        List<Object[]> bookedMinutesPerTurf(@Param("rangeStart") java.time.Instant rangeStart, @Param("rangeEnd") java.time.Instant rangeEnd);
}
