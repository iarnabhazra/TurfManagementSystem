package com.tms.repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.tms.model.BookingEquipment;

import java.time.LocalDateTime;

@Repository
public interface BookingEquipmentRepository extends CrudRepository<BookingEquipment, BookingEquipment.BookingEquipmentId> {

    @Query(value = "SELECT COALESCE(SUM(be.quantity),0) FROM booking_equipment be JOIN bookings b ON be.booking_id = b.id "
            + "WHERE be.equipment_id = :equipmentId AND b.start_time < :end AND b.end_time > :start", nativeQuery = true)
    Long sumReserved(@Param("equipmentId") Long equipmentId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Modifying
    @Transactional
    @Query(value = "DELETE FROM booking_equipment WHERE booking_id = :bookingId", nativeQuery = true)
    void deleteByBookingId(@Param("bookingId") Long bookingId);

    @Query(value = "SELECT be.booking_id as bookingId, be.equipment_id as equipmentId, be.quantity as quantity, be.price as price FROM booking_equipment be WHERE be.booking_id = :bookingId", nativeQuery = true)
    java.util.List<java.util.Map<String, Object>> findByBookingIdRaw(@Param("bookingId") Long bookingId);
}
