package com.tms.repository;

import com.tms.model.Payment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @Query(value = "SELECT DATE(p.transaction_time) AS day, SUM(p.amount) AS revenue " +
	    "FROM payments p WHERE p.transaction_time BETWEEN :start AND :end " +
	    "GROUP BY DATE(p.transaction_time) ORDER BY DATE(p.transaction_time) ASC",
	    countQuery = "SELECT COUNT(DISTINCT DATE(p.transaction_time)) FROM payments p WHERE p.transaction_time BETWEEN :start AND :end",
	    nativeQuery = true)
    Page<Object[]> revenueByDay(@Param("start") java.time.Instant start, @Param("end") java.time.Instant end, Pageable pageable);

    @Query(value = "SELECT t.id AS turf_id, t.name AS turf_name, SUM(p.amount) AS revenue " +
	    "FROM payments p JOIN bookings b ON p.booking_id = b.id JOIN turfs t ON b.turf_id = t.id " +
	    "WHERE p.transaction_time BETWEEN :start AND :end " +
	    "GROUP BY t.id, t.name ORDER BY revenue DESC",
	    countQuery = "SELECT COUNT(DISTINCT t.id) FROM payments p JOIN bookings b ON p.booking_id = b.id JOIN turfs t ON b.turf_id = t.id WHERE p.transaction_time BETWEEN :start AND :end",
	    nativeQuery = true)
    Page<Object[]> revenueByTurf(@Param("start") java.time.Instant start, @Param("end") java.time.Instant end, Pageable pageable);
}
